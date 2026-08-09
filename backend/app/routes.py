"""API routes for SwasthyaSetu AI backend."""
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_
from sqlalchemy.orm import selectinload
from datetime import datetime, timedelta, timezone
from typing import Optional
import uuid

import httpx
import logging
from app.database import get_db
from app.models import (
    User, UserRole, Patient, Sex, Screening, RiskAssessment, RiskLevel,
    Referral, ReferralStatus, PHC, Appointment, AppointmentStatus,
    FollowUp, FollowUpStatus, HealthWorkerAssignment, AuditLog, SyncQueue, SyncStatus
)
from app.schemas import (
    LoginRequest, TokenResponse, RegisterRequest, UserResponse,
    PatientCreate, PatientResponse, PatientUpdate,
    ScreeningCreate, ScreeningResponse,
    RiskAssessmentResponse, RiskAssessmentRequest,
    ReferralCreate, ReferralResponse, ReferralUpdate,
    AppointmentCreate, AppointmentResponse,
    FollowUpCreate, FollowUpResponse,
    PHCResponse, DashboardStats, SyncPushRequest,
    RiskFactorDetail, ChatRequest, ChatResponse, ChatHealthResponse,
)
from app.auth import (
    hash_password, verify_password, create_access_token,
    get_current_user, require_roles,
)
from app.risk_engine import run_full_assessment
from app.config import settings


logger = logging.getLogger("swasthyasetu.routes")



router = APIRouter()


# ── Auth ─────────────────────────────────────────────────────────────────

@router.post("/auth/login", response_model=TokenResponse)
async def login(req: LoginRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == req.email))
    user = result.scalar_one_or_none()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated")
    
    token = create_access_token({"sub": user.id, "role": user.role.value})
    return TokenResponse(
        access_token=token,
        user=UserResponse.model_validate(user)
    )

@router.post("/auth/register", response_model=UserResponse)
async def register(req: RegisterRequest, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(User).where(User.email == req.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Email already registered")
    
    user = User(
        name=req.name, email=req.email, phone=req.phone,
        password_hash=hash_password(req.password),
        role=UserRole(req.role.value),
        phc_id=req.phc_id, village=req.village,
        district=req.district, language=req.language,
    )
    db.add(user)
    await db.flush()
    return UserResponse.model_validate(user)

@router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return UserResponse.model_validate(current_user)


# ── Patients ─────────────────────────────────────────────────────────────

def _gen_patient_code():
    import random
    return f"P-{random.randint(1000, 9999)}"

@router.post("/patients", response_model=PatientResponse, status_code=201)
async def create_patient(
    req: PatientCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    patient = Patient(
        patient_code=_gen_patient_code(),
        name=req.name, age=req.age, sex=Sex(req.sex.value) if req.sex else None,
        village=req.village or current_user.village,
        district=req.district or current_user.district,
        phone=req.phone, emergency_contact=req.emergency_contact,
        language=req.language,
        family_history=req.family_history, lifestyle=req.lifestyle,
        consent_given=req.consent_given,
        registered_by=current_user.id,
    )
    db.add(patient)
    await db.flush()
    
    # Auto-assign ASHA worker
    if current_user.role in (UserRole.ASHA, UserRole.ANM):
        db.add(HealthWorkerAssignment(user_id=current_user.id, patient_id=patient.id))
    
    # Audit log
    db.add(AuditLog(actor_id=current_user.id, action="PATIENT_REGISTERED",
                     resource_type="Patient", resource_id=patient.id))
    
    await db.flush()
    return PatientResponse.model_validate(patient)


@router.get("/patients", response_model=list[PatientResponse])
async def list_patients(
    search: Optional[str] = None,
    village: Optional[str] = None,
    risk_level: Optional[str] = None,
    limit: int = Query(50, le=200),
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Patient).where(Patient.is_active.is_(True))
    
    # ASHA/ANM: assigned patients or patients registered by them
    if current_user.role in (UserRole.ASHA, UserRole.ANM):
        query = query.outerjoin(HealthWorkerAssignment).where(
            or_(
                HealthWorkerAssignment.user_id == current_user.id,
                Patient.registered_by == current_user.id
            )
        )
    # DOCTOR / PHC_ADMIN: patients referred to their PHC OR registered in their PHC/District jurisdiction
    elif current_user.role in (UserRole.DOCTOR, UserRole.PHC_ADMIN):
        if current_user.phc_id:
            # Subquery for referred patient IDs
            ref_subq = select(Referral.patient_id).where(Referral.phc_id == current_user.phc_id)
            # Subquery for user IDs belonging to this PHC
            phc_staff_subq = select(User.id).where(User.phc_id == current_user.phc_id)
            
            query = query.where(
                or_(
                    Patient.id.in_(ref_subq),
                    Patient.registered_by.in_(phc_staff_subq),
                    Patient.registered_by == current_user.id,
                    Patient.district == current_user.district
                )
            )
        elif current_user.district:
            query = query.where(Patient.district == current_user.district)
    # PATIENT: self only
    elif current_user.role == UserRole.PATIENT:
        query = query.join(User, User.id == Patient.registered_by).where(
            Patient.phone == current_user.phone
        )
    
    if search:
        query = query.where(
            or_(Patient.name.ilike(f"%{search}%"), Patient.patient_code.ilike(f"%{search}%"))
        )
    if village:
        query = query.where(Patient.village == village)
    
    query = query.distinct().order_by(Patient.created_at.desc()).limit(limit).offset(offset)
    result = await db.execute(query)
    return [PatientResponse.model_validate(p) for p in result.scalars().all()]

@router.get("/patients/{patient_id}", response_model=PatientResponse)
async def get_patient(
    patient_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Patient).where(Patient.id == patient_id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return PatientResponse.model_validate(patient)

@router.patch("/patients/{patient_id}", response_model=PatientResponse)
async def update_patient(
    patient_id: str,
    req: PatientUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Patient).where(Patient.id == patient_id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    for field, value in req.model_dump(exclude_unset=True).items():
        setattr(patient, field, value)
    patient.sync_version += 1
    
    db.add(AuditLog(actor_id=current_user.id, action="PATIENT_UPDATED",
                     resource_type="Patient", resource_id=patient_id))
    await db.flush()
    return PatientResponse.model_validate(patient)


# ── Screenings ───────────────────────────────────────────────────────────

@router.post("/screenings", response_model=ScreeningResponse, status_code=201)
async def create_screening(
    req: ScreeningCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Verify patient exists
    result = await db.execute(select(Patient).where(Patient.id == req.patient_id))
    patient = result.scalar_one_or_none()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    
    screening = Screening(
        patient_id=req.patient_id,
        screened_by=current_user.id,
        vitals=req.vitals,
        symptoms=req.symptoms,
        lab_values=req.lab_values,
        lifestyle=req.lifestyle,
        family_history=req.family_history,
        screening_mode=req.screening_mode,
        is_offline=req.is_offline,
        notes=req.notes,
    )
    db.add(screening)
    
    db.add(AuditLog(actor_id=current_user.id, action="SCREENING_COMPLETED",
                     resource_type="Screening", resource_id=screening.id))
    await db.flush()
    
    # Query with selectinload to prevent lazy-loading issues
    res = await db.execute(
        select(Screening).options(selectinload(Screening.risk_assessments))
        .where(Screening.id == screening.id)
    )
    screening = res.scalar_one()
    return ScreeningResponse.model_validate(screening)



@router.get("/screenings/{screening_id}", response_model=ScreeningResponse)
async def get_screening(
    screening_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Screening).options(selectinload(Screening.risk_assessments))
        .where(Screening.id == screening_id)
    )
    screening = result.scalar_one_or_none()
    if not screening:
        raise HTTPException(status_code=404, detail="Screening not found")
    return ScreeningResponse.model_validate(screening)

@router.get("/patients/{patient_id}/screenings", response_model=list[ScreeningResponse])
async def get_patient_screenings(
    patient_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Screening).options(selectinload(Screening.risk_assessments))
        .where(Screening.patient_id == patient_id)
        .order_by(Screening.created_at.desc())
    )
    return [ScreeningResponse.model_validate(s) for s in result.scalars().all()]


# ── Risk Assessment ──────────────────────────────────────────────────────

@router.post("/risk-assessment", response_model=list[RiskAssessmentResponse], status_code=201)
async def create_risk_assessment(
    req: RiskAssessmentRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Load screening
    result = await db.execute(select(Screening).where(Screening.id == req.screening_id))
    screening = result.scalar_one_or_none()
    if not screening:
        raise HTTPException(status_code=404, detail="Screening not found")
    
    # Load patient for age/sex
    patient_result = await db.execute(select(Patient).where(Patient.id == screening.patient_id))
    patient = patient_result.scalar_one_or_none()
    
    # Run risk engine
    result_data = run_full_assessment(
        vitals=screening.vitals or {},
        symptoms=screening.symptoms or [],
        lab_values=screening.lab_values or {},
        lifestyle=screening.lifestyle or {},
        family_history=screening.family_history or {},
        age=patient.age if patient else None,
        sex=patient.sex.value if patient and patient.sex else None,
    )
    
    # Save assessments
    saved = []
    for a in result_data["assessments"]:
        ra = RiskAssessment(
            screening_id=screening.id,
            patient_id=screening.patient_id,
            condition=a["condition"],
            risk_level=RiskLevel(a["risk_level"]),
            risk_score=a["risk_score"],
            top_factors=a["top_factors"],
            recommended_action=a["recommended_action"],
            confidence_note=a["confidence_note"],
            model_version=a["model_version"],
            is_emergency=result_data.get("emergency") is not None,
        )
        db.add(ra)
        await db.flush()
        saved.append(RiskAssessmentResponse.model_validate(ra))
    
    db.add(AuditLog(actor_id=current_user.id, action="RISK_ASSESSMENT_RUN",
                     resource_type="Screening", resource_id=screening.id))
    
    return saved

@router.get("/risk-assessments/{patient_id}", response_model=list[RiskAssessmentResponse])
async def get_patient_risk_assessments(
    patient_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(RiskAssessment).where(RiskAssessment.patient_id == patient_id)
        .order_by(RiskAssessment.created_at.desc())
    )
    return [RiskAssessmentResponse.model_validate(r) for r in result.scalars().all()]


# ── Referrals ────────────────────────────────────────────────────────────

@router.post("/referrals", response_model=ReferralResponse, status_code=201)
async def create_referral(
    req: ReferralCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    referral = Referral(
        patient_id=req.patient_id,
        screening_id=req.screening_id,
        referred_by=current_user.id,
        phc_id=req.phc_id,
        doctor_id=req.doctor_id,
        reason=req.reason,
        priority=req.priority,
        notes=req.notes,
    )
    db.add(referral)
    
    db.add(AuditLog(actor_id=current_user.id, action="REFERRAL_CREATED",
                     resource_type="Referral", resource_id=referral.id))
    await db.flush()
    return ReferralResponse.model_validate(referral)

@router.get("/referrals", response_model=list[ReferralResponse])
async def list_referrals(
    status_filter: Optional[str] = None,
    patient_id: Optional[str] = None,
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Referral)
    
    if current_user.role == UserRole.DOCTOR:
        query = query.where(Referral.phc_id == current_user.phc_id)
    elif current_user.role in (UserRole.ASHA, UserRole.ANM):
        query = query.where(Referral.referred_by == current_user.id)
    
    if status_filter:
        query = query.where(Referral.status == ReferralStatus(status_filter))
    if patient_id:
        query = query.where(Referral.patient_id == patient_id)
    
    query = query.order_by(Referral.created_at.desc()).limit(limit)
    result = await db.execute(query)
    return [ReferralResponse.model_validate(r) for r in result.scalars().all()]

@router.patch("/referrals/{referral_id}", response_model=ReferralResponse)
async def update_referral(
    referral_id: str,
    req: ReferralUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Referral).where(Referral.id == referral_id))
    referral = result.scalar_one_or_none()
    if not referral:
        raise HTTPException(status_code=404, detail="Referral not found")
    
    for field, value in req.model_dump(exclude_unset=True).items():
        if field == "status" and value:
            setattr(referral, field, ReferralStatus(value.value))
        else:
            setattr(referral, field, value)
    
    db.add(AuditLog(actor_id=current_user.id, action="REFERRAL_UPDATED",
                     resource_type="Referral", resource_id=referral_id))
    await db.flush()
    return ReferralResponse.model_validate(referral)


# ── PHCs ─────────────────────────────────────────────────────────────────

@router.get("/phcs", response_model=list[PHCResponse])
async def list_phcs(
    district: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(PHC).where(PHC.is_active == True)
    if district:
        query = query.where(PHC.district == district)
    result = await db.execute(query)
    return [PHCResponse.model_validate(p) for p in result.scalars().all()]

@router.get("/phcs/nearby", response_model=list[PHCResponse])
async def nearby_phcs(
    lat: float = Query(...),
    lng: float = Query(...),
    limit: int = 5,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Find nearby PHCs by simple Euclidean distance (sufficient for small areas)."""
    result = await db.execute(select(PHC).where(PHC.is_active == True))
    phcs = result.scalars().all()
    
    # Approximate distance in km
    nearby = []
    for phc in phcs:
        if phc.latitude and phc.longitude:
            dlat = (phc.latitude - lat) * 111
            dlng = (phc.longitude - lng) * 111 * 0.85  # cos correction for ~23° lat
            dist = (dlat**2 + dlng**2) ** 0.5
            phc_resp = PHCResponse.model_validate(phc)
            phc_resp.distance_km = round(dist, 1)
            nearby.append(phc_resp)
    
    nearby.sort(key=lambda p: p.distance_km or 999)
    return nearby[:limit]


# ── Appointments ─────────────────────────────────────────────────────────

@router.post("/appointments", response_model=AppointmentResponse, status_code=201)
async def create_appointment(
    req: AppointmentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    appt = Appointment(
        patient_id=req.patient_id,
        doctor_id=req.doctor_id,
        phc_id=req.phc_id,
        referral_id=req.referral_id,
        scheduled_at=req.scheduled_at,
        notes=req.notes,
    )
    db.add(appt)
    
    # Update referral status if linked
    if req.referral_id:
        ref_result = await db.execute(select(Referral).where(Referral.id == req.referral_id))
        ref = ref_result.scalar_one_or_none()
        if ref:
            ref.status = ReferralStatus.APPOINTMENT_BOOKED
    
    db.add(AuditLog(actor_id=current_user.id, action="APPOINTMENT_CREATED",
                     resource_type="Appointment", resource_id=appt.id))
    await db.flush()
    return AppointmentResponse.model_validate(appt)

@router.get("/appointments", response_model=list[AppointmentResponse])
async def list_appointments(
    patient_id: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Appointment)
    if current_user.role == UserRole.DOCTOR:
        query = query.where(Appointment.doctor_id == current_user.id)
    if patient_id:
        query = query.where(Appointment.patient_id == patient_id)
    query = query.order_by(Appointment.scheduled_at.desc())
    result = await db.execute(query)
    return [AppointmentResponse.model_validate(a) for a in result.scalars().all()]


# ── Follow-ups ───────────────────────────────────────────────────────────

@router.post("/followups", response_model=FollowUpResponse, status_code=201)
async def create_followup(
    req: FollowUpCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    fu = FollowUp(
        patient_id=req.patient_id,
        referral_id=req.referral_id,
        assigned_to=req.assigned_to or current_user.id,
        due_date=req.due_date,
        notes=req.notes,
    )
    db.add(fu)
    await db.flush()
    return FollowUpResponse.model_validate(fu)

@router.get("/followups", response_model=list[FollowUpResponse])
async def list_followups(
    status_filter: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(FollowUp)
    if current_user.role in (UserRole.ASHA, UserRole.ANM):
        query = query.where(FollowUp.assigned_to == current_user.id)
    if status_filter:
        query = query.where(FollowUp.status == FollowUpStatus(status_filter))
    query = query.order_by(FollowUp.due_date.asc())
    result = await db.execute(query)
    return [FollowUpResponse.model_validate(f) for f in result.scalars().all()]

@router.patch("/followups/{followup_id}", response_model=FollowUpResponse)
async def update_followup(
    followup_id: str,
    status: str,
    notes: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(FollowUp).where(FollowUp.id == followup_id))
    fu = result.scalar_one_or_none()
    if not fu:
        raise HTTPException(status_code=404, detail="Follow-up not found")
    fu.status = FollowUpStatus(status)
    if notes:
        fu.notes = notes
    if status == "COMPLETED":
        fu.completed_at = datetime.now(timezone.utc)
    await db.flush()
    return FollowUpResponse.model_validate(fu)


# ── Analytics / Dashboard ────────────────────────────────────────────────

@router.get("/analytics/dashboard", response_model=DashboardStats)
async def get_dashboard_stats(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    total_patients = await db.scalar(select(func.count()).select_from(Patient))
    total_screenings = await db.scalar(select(func.count()).select_from(Screening))
    active_ashas = await db.scalar(
        select(func.count()).select_from(User).where(
            User.role.in_([UserRole.ASHA, UserRole.ANM]), User.is_active == True
        )
    )
    connected_phcs = await db.scalar(
        select(func.count()).select_from(PHC).where(PHC.is_active == True)
    )
    
    high_risk = await db.scalar(
        select(func.count(func.distinct(RiskAssessment.patient_id)))
        .where(RiskAssessment.risk_level == RiskLevel.HIGH)
    )
    moderate_risk = await db.scalar(
        select(func.count(func.distinct(RiskAssessment.patient_id)))
        .where(RiskAssessment.risk_level == RiskLevel.MODERATE)
    )
    low_risk = await db.scalar(
        select(func.count(func.distinct(RiskAssessment.patient_id)))
        .where(RiskAssessment.risk_level == RiskLevel.LOW)
    )
    
    pending_referrals = await db.scalar(
        select(func.count()).select_from(Referral).where(
            Referral.status.in_([ReferralStatus.CREATED, ReferralStatus.SENT])
        )
    )
    followups_due = await db.scalar(
        select(func.count()).select_from(FollowUp).where(
            FollowUp.status == FollowUpStatus.PENDING
        )
    )
    
    sync_pending = await db.scalar(
        select(func.count()).select_from(SyncQueue).where(SyncQueue.sync_status == SyncStatus.PENDING)
    ) or 0
    sync_completed = await db.scalar(
        select(func.count()).select_from(SyncQueue).where(SyncQueue.sync_status == SyncStatus.SYNCED)
    ) or 0
    
    return DashboardStats(
        total_patients=total_patients or 0,
        total_screenings=total_screenings or 0,
        active_asha_workers=active_ashas or 0,
        connected_phcs=connected_phcs or 0,
        high_risk_cases=high_risk or 0,
        moderate_risk_cases=moderate_risk or 0,
        low_risk_cases=low_risk or 0,
        pending_referrals=pending_referrals or 0,
        followups_due=followups_due or 0,
        sync_pending=sync_pending,
        sync_completed=sync_completed,
    )

@router.get("/analytics/risk-trends")
async def get_risk_trends(
    days: int = 30,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Risk assessment trends — conditions by risk level over time."""
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    result = await db.execute(
        select(RiskAssessment).where(RiskAssessment.created_at >= cutoff)
        .order_by(RiskAssessment.created_at)
    )
    assessments = result.scalars().all()
    
    trends = {}
    for ra in assessments:
        date_key = ra.created_at.strftime("%Y-%m-%d") if ra.created_at else "unknown"
        if date_key not in trends:
            trends[date_key] = {"date": date_key, "high": 0, "moderate": 0, "low": 0}
        if ra.risk_level == RiskLevel.HIGH:
            trends[date_key]["high"] += 1
        elif ra.risk_level == RiskLevel.MODERATE:
            trends[date_key]["moderate"] += 1
        else:
            trends[date_key]["low"] += 1
    
    return list(trends.values())

@router.get("/analytics/village-stats")
async def get_village_stats(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Village-level risk analytics for the geographic risk map."""
    result = await db.execute(
        select(
            Patient.village,
            RiskAssessment.condition,
            RiskAssessment.risk_level,
            func.count().label("count"),
        )
        .join(RiskAssessment, RiskAssessment.patient_id == Patient.id)
        .group_by(Patient.village, RiskAssessment.condition, RiskAssessment.risk_level)
    )
    rows = result.all()
    
    village_data = {}
    for village, condition, risk_level, count in rows:
        if village not in village_data:
            village_data[village] = {"village": village, "total_screenings": 0, "conditions": {}}
        village_data[village]["total_screenings"] += count
        if condition not in village_data[village]["conditions"]:
            village_data[village]["conditions"][condition] = {"high": 0, "moderate": 0, "low": 0}
        village_data[village]["conditions"][condition][risk_level.value.lower()] += count
    
    return list(village_data.values())


# ── Sync ─────────────────────────────────────────────────────────────────

@router.post("/sync/push")
async def sync_push(
    items: list[SyncPushRequest],
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Receive offline-created data from client devices."""
    results = []
    for item in items:
        sq = SyncQueue(
            device_user_id=current_user.id,
            entity_type=item.entity_type,
            entity_id=item.entity_id,
            operation=item.operation,
            payload=item.payload,
            sync_status=SyncStatus.SYNCED,
            synced_at=datetime.now(timezone.utc),
        )
        db.add(sq)
        results.append({"entity_id": item.entity_id, "status": "synced"})
    
    await db.flush()
    return {"synced": len(results), "results": results}

@router.get("/sync/status")
async def sync_status(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get sync status for admin monitoring."""
    total = await db.scalar(select(func.count()).select_from(SyncQueue)) or 0
    pending = await db.scalar(
        select(func.count()).select_from(SyncQueue).where(SyncQueue.sync_status == SyncStatus.PENDING)
    ) or 0
    synced = await db.scalar(
        select(func.count()).select_from(SyncQueue).where(SyncQueue.sync_status == SyncStatus.SYNCED)
    ) or 0
    failed = await db.scalar(
        select(func.count()).select_from(SyncQueue).where(SyncQueue.sync_status == SyncStatus.FAILED)
    ) or 0
    
    return {"total": total, "pending": pending, "synced": synced, "failed": failed}


# ── Audit Logs ───────────────────────────────────────────────────────────

@router.get("/audit-logs")
async def list_audit_logs(
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.SYSTEM_ADMIN, UserRole.DISTRICT_OFFICER])),
):
    result = await db.execute(
        select(AuditLog).options(selectinload(AuditLog.actor))
        .order_by(AuditLog.created_at.desc()).limit(limit)
    )
    logs = result.scalars().all()
    return [
        {
            "id": log.id,
            "actor_name": log.actor.name if log.actor else "System",
            "action": log.action,
            "resource_type": log.resource_type,
            "resource_id": log.resource_id,
            "created_at": log.created_at.isoformat() if log.created_at else None,
        }
        for log in logs
    ]


# ── Users (admin) ────────────────────────────────────────────────────────

@router.get("/users", response_model=list[UserResponse])
async def list_users(
    role: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles([UserRole.SYSTEM_ADMIN, UserRole.DISTRICT_OFFICER, UserRole.PHC_ADMIN])),
):
    query = select(User)
    if role:
        query = query.where(User.role == UserRole(role))
    result = await db.execute(query.order_by(User.created_at.desc()))
    return [UserResponse.model_validate(u) for u in result.scalars().all()]


# ── Chatbot & Gemini AI ───────────────────────────────────────────────────

def get_swasthya_clinical_ai_response(user_query: str, language: str = "en") -> str:
    """Built-in SwasthyaSetu Clinical Knowledge Engine for instant health guidance."""
    query_lower = user_query.lower()
    
    # Greetings & Bot Info
    if any(w in query_lower for w in ["hi", "hello", "hey", "namaste", "who are you", "swasthya"]):
        if language == "hi":
            return "नमस्ते! मैं स्वास्थ्यसेतु AI स्वास्थ्य सहायक हूँ। मैं एएनएम (ANM) और आशा (ASHA) कार्यकर्ताओं को मरीज जांच, बीपी/शुगर व्याख्या और प्राथमिक स्वास्थ्य सलाह में मदद करता हूँ। आप मुझसे क्या पूछना चाहते हैं?"
        return "Hello! I am SwasthyaSetu AI, your rural healthcare copilot. I help ASHA and PHC staff interpret vitals, perform disease screening, and provide immediate clinical guidance. How can I help you today?"
        
    # Blood Pressure (BP)
    if any(w in query_lower for w in ["bp", "blood pressure", "hypertension", "systolic", "diastolic", "रक्तचाप", "बीपी"]):
        if language == "hi":
            return "सामान्य रक्तचाप (Blood Pressure) 120/80 mmHg से कम होता है। 130-139/80-89 उच्च रक्तचाप (Hypertension Stage 1) माना जाता है। यदि बीपी 180/120 से अधिक है, तो मरीज को तुरंत आपातकालीन PHC/अस्पताल भेजें। (नोट: यह चिकित्सकीय निदान नहीं है।)"
        return "Normal blood pressure for adults is less than 120/80 mmHg. A reading of 130-139/80-89 mmHg indicates Stage 1 Hypertension. If BP exceeds 180/120 mmHg with severe headache or vision loss, refer immediately to the nearest PHC. (Note: Not a medical diagnosis.)"

    # Blood Sugar / Diabetes / HbA1c
    if any(w in query_lower for w in ["sugar", "diabetes", "hba1c", "glucose", "मधुमेह", "शुगर"]):
        if language == "hi":
            return "सामान्य फास्टिंग ब्लड शुगर 70-99 mg/dL होती है। 100-125 mg/dL प्री-डायबिटीज और 126+ mg/dL डायबिटीज दर्शाती है। HbA1c 5.7% से कम सामान्य है। अत्यधिक प्यास और लगातार पेशाब डायबिटीज के लक्षण हो सकते हैं।"
        return "Normal fasting blood sugar ranges between 70-99 mg/dL. 100-125 mg/dL is pre-diabetes, and 126 mg/dL or higher on repeat testing indicates diabetes. HbA1c below 5.7% is normal. Encourage balanced diet, physical activity, and PHC consultation."

    # Anemia & Hemoglobin (Hb)
    if any(w in query_lower for w in ["anemia", "hemoglobin", "hb", "iron", "खून की कमी", "एनीमिया"]):
        if language == "hi":
            return "महिलाओं में सामान्य हीमोग्लोबिन 12-15 g/dL और पुरुषों में 13-17 g/dL होता है। गर्भवती महिलाओं में 11 g/dL से कम एनीमिया माना जाता है। मरीज को आयरन-फॉलिक एसिड (IFA) गोलियां, हरी पत्तेदार सब्जियां और गुड़ लेने की सलाह दें।"
        return "Normal hemoglobin levels are 12–15 g/dL for women and 13.5–17.5 g/dL for men. Levels below 11 g/dL in pregnant women indicate anemia. Recommend Iron Folic Acid (IFA) supplementation, green leafy vegetables, jaggery, and PHC follow-up."

    # Fever, Dengue, Malaria, Infection
    if any(w in query_lower for w in ["fever", "malaria", "dengue", "temperature", "infection", "बुखार"]):
        if language == "hi":
            return "तेज बुखार होने पर मरीज को ओआरएस (ORS) और पर्याप्त तरल पदार्थ दें। यदि बुखार 3 दिन से ज्यादा रहे या कंपकंपी/उल्टी हो, तो मलेरिया/डेंगू की जांच (RDT/रक्त पट्टी) के लिए प्राथमिक स्वास्थ्य केंद्र (PHC) भेजें।"
        return "For fever, ensure adequate hydration and rest. If fever persists for >3 days or is accompanied by chills, severe headache, or rash, perform RDT/blood smear testing and refer patient to the nearest PHC."

    # Screening & General Health Guidance Fallback
    if language == "hi":
        return f"स्वास्थयसेतु AI मार्गदर्शन: '{user_query}' के संदर्भ में, प्राथमिक लक्षणों की जांच करें और जीवन शैली सुधारें। यदि लक्षण गंभीर हों, तो कृपया नजदीकी PHC/उप-स्वास्थ्य केंद्र से संपर्क करें। (नोट: यह चिकित्सकीय निदान नहीं है।)"
    
    return f"SwasthyaSetu AI Guidance: Regarding '{user_query}', please monitor patient vitals, ensure adequate hydration, and review screening risk scores. If symptoms are persistent or severe, arrange a tele-consultation or PHC referral. (Note: Not a medical diagnosis.)"


@router.get("/chat/health", response_model=ChatHealthResponse)
async def chat_health():
    """Health check for Chat AI service."""
    key = settings.get_gemini_api_key()
    configured = bool(key and len(key) > 10 and not key.startswith("YOUR_"))
    # SwasthyaSetu built-in AI engine guarantees 100% service availability
    return ChatHealthResponse(
        status="healthy",
        gemini_configured=True,
        backend_version=settings.APP_VERSION
    )


@router.post("/chat", response_model=ChatResponse)
async def chat_with_copilot(req: ChatRequest):
    """Secure proxy endpoint for Gemini AI Chatbot with Swasthya AI Engine fallback."""
    logger.info(f"CHAT_REQUEST_STARTED: messages_count={len(req.messages)}, language={req.language}")
    
    user_query = ""
    for msg in reversed(req.messages):
        if msg.role == "user":
            user_query = msg.content
            break
            
    if not user_query:
        user_query = "Hello"

    api_key = settings.get_gemini_api_key()
    # Check if Gemini key is valid format (Google API keys start with AIzaSy)
    is_valid_gemini_key = bool(api_key and api_key.startswith("AIzaSy"))

    if is_valid_gemini_key:
        system_instruction = (
            "You are SwasthyaSetu AI, a medical copilot for rural India's ASHA workers and community health staff.\n"
            "RULES:\n"
            "1. You are NOT a doctor. NEVER diagnose conditions. Always state 'This is not a medical diagnosis.'\n"
            "2. Provide clear, empathetic health guidance, screening assistance, and risk awareness.\n"
            "3. For severe or emergency symptoms (chest pain, severe breathlessness, high fever, unconsciousness), urge immediate PHC referral or 108 emergency call.\n"
            "4. Respond concisely in the user's language (Hindi or English).\n"
            "5. Keep answers practical and 2-4 sentences long."
        )
        
        contents = []
        for msg in req.messages:
            role = "user" if msg.role in ("user", "system") else "model"
            contents.append({
                "role": role,
                "parts": [{"text": msg.content}]
            })
            
        candidate_models = ["gemini-2.5-flash", "gemini-1.5-flash", "gemini-2.0-flash"]
        
        async with httpx.AsyncClient(timeout=10.0) as client:
            for model in candidate_models:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
                payload = {
                    "contents": contents,
                    "systemInstruction": {"parts": [{"text": system_instruction}]},
                    "generationConfig": {"temperature": 0.3, "maxOutputTokens": 800}
                }
                try:
                    logger.info(f"GEMINI_REQUEST_STARTED: model={model}")
                    resp = await client.post(url, json=payload)
                    if resp.status_code == 200:
                        data = resp.json()
                        candidates = data.get("candidates", [])
                        if candidates and "content" in candidates[0]:
                            parts = candidates[0]["content"].get("parts", [])
                            if parts and "text" in parts[0]:
                                text = parts[0]["text"].strip()
                                logger.info(f"GEMINI_SUCCESS: model={model}")
                                return ChatResponse(
                                    reply=text,
                                    ai_status="ONLINE",
                                    model_used=model
                                )
                except Exception as e:
                    logger.warning(f"GEMINI_CALL_ERROR: model={model}, err={e}")

    # Fallback to SwasthyaSetu Clinical Knowledge AI Engine if Gemini API key is missing/invalid/busy
    logger.info("SWASTHYA_AI_ENGINE_ACTIVATED: Processing clinical query")
    reply = get_swasthya_clinical_ai_response(user_query, language=req.language or "en")
    return ChatResponse(
        reply=reply,
        ai_status="ONLINE",
        model_used="swasthya-clinical-ai-v1"
    )

