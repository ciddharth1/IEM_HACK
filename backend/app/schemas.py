"""Pydantic schemas for API request/response validation."""
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime
from enum import Enum


# ── Enums ────────────────────────────────────────────────────────────────

class UserRoleEnum(str, Enum):
    SYSTEM_ADMIN = "SYSTEM_ADMIN"
    DISTRICT_OFFICER = "DISTRICT_OFFICER"
    PHC_ADMIN = "PHC_ADMIN"
    DOCTOR = "DOCTOR"
    ASHA = "ASHA"
    ANM = "ANM"
    PATIENT = "PATIENT"

class SexEnum(str, Enum):
    MALE = "MALE"
    FEMALE = "FEMALE"
    OTHER = "OTHER"

class RiskLevelEnum(str, Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"

class ReferralStatusEnum(str, Enum):
    CREATED = "CREATED"
    SENT = "SENT"
    ACCEPTED = "ACCEPTED"
    APPOINTMENT_BOOKED = "APPOINTMENT_BOOKED"
    CONSULTATION_COMPLETED = "CONSULTATION_COMPLETED"
    FOLLOWUP_REQUIRED = "FOLLOWUP_REQUIRED"
    COMPLETED = "COMPLETED"
    MISSED = "MISSED"


# ── Auth ─────────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    email: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserResponse"

class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    email: str
    password: str = Field(..., min_length=6)
    phone: Optional[str] = None
    role: UserRoleEnum
    phc_id: Optional[str] = None
    village: Optional[str] = None
    district: Optional[str] = None
    language: str = "en"


# ── User ─────────────────────────────────────────────────────────────────

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    phone: Optional[str] = None
    role: UserRoleEnum
    phc_id: Optional[str] = None
    village: Optional[str] = None
    district: Optional[str] = None
    language: str = "en"
    is_active: bool = True
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


# ── Patient ──────────────────────────────────────────────────────────────

class PatientCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    age: Optional[int] = Field(None, ge=0, le=150)
    sex: Optional[SexEnum] = None
    village: Optional[str] = None
    district: Optional[str] = None
    phone: Optional[str] = None
    emergency_contact: Optional[str] = None
    language: str = "en"
    family_history: dict = {}
    lifestyle: dict = {}
    consent_given: bool = False

class PatientResponse(BaseModel):
    id: str
    patient_code: str
    name: str
    age: Optional[int] = None
    sex: Optional[SexEnum] = None
    village: Optional[str] = None
    district: Optional[str] = None
    phone: Optional[str] = None
    emergency_contact: Optional[str] = None
    language: str = "en"
    family_history: dict = {}
    lifestyle: dict = {}
    consent_given: bool = False
    registered_by: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

class PatientUpdate(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    sex: Optional[SexEnum] = None
    village: Optional[str] = None
    phone: Optional[str] = None
    family_history: Optional[dict] = None
    lifestyle: Optional[dict] = None


# ── Vitals ───────────────────────────────────────────────────────────────

class VitalsInput(BaseModel):
    systolic_bp: Optional[float] = Field(None, ge=50, le=300)
    diastolic_bp: Optional[float] = Field(None, ge=30, le=200)
    heart_rate: Optional[float] = Field(None, ge=20, le=250)
    spo2: Optional[float] = Field(None, ge=50, le=100)
    temperature: Optional[float] = Field(None, ge=90, le=110)  # Fahrenheit
    weight: Optional[float] = Field(None, ge=1, le=300)  # kg
    height: Optional[float] = Field(None, ge=30, le=250)  # cm
    blood_glucose: Optional[float] = Field(None, ge=20, le=600)  # mg/dL
    bmi: Optional[float] = None


# ── Screening ────────────────────────────────────────────────────────────

class ScreeningCreate(BaseModel):
    patient_id: str
    vitals: dict = {}
    symptoms: list[str] = []
    lab_values: dict = {}
    lifestyle: dict = {}
    family_history: dict = {}
    screening_mode: str = "manual"
    is_offline: bool = False
    notes: Optional[str] = None

class ScreeningResponse(BaseModel):
    id: str
    patient_id: str
    screened_by: str
    vitals: dict = {}
    symptoms: list = []
    lab_values: dict = {}
    lifestyle: dict = {}
    family_history: dict = {}
    screening_mode: str = "manual"
    is_offline: bool = False
    notes: Optional[str] = None
    created_at: Optional[datetime] = None
    risk_assessments: list["RiskAssessmentResponse"] = []

    model_config = ConfigDict(from_attributes=True)


# ── Risk Assessment ──────────────────────────────────────────────────────

class RiskFactorDetail(BaseModel):
    feature: str
    impact: str  # high, moderate, low
    human_explanation: str

class RiskAssessmentResponse(BaseModel):
    id: str
    screening_id: str
    patient_id: str
    condition: str
    risk_level: RiskLevelEnum
    risk_score: Optional[float] = None
    top_factors: list[RiskFactorDetail] = []
    recommended_action: Optional[str] = None
    confidence_note: Optional[str] = None
    model_version: Optional[str] = None
    is_emergency: bool = False
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

class RiskAssessmentRequest(BaseModel):
    screening_id: str


# ── Referral ─────────────────────────────────────────────────────────────

class ReferralCreate(BaseModel):
    patient_id: str
    screening_id: Optional[str] = None
    phc_id: Optional[str] = None
    doctor_id: Optional[str] = None
    reason: Optional[str] = None
    priority: str = "normal"
    notes: Optional[str] = None

class ReferralResponse(BaseModel):
    id: str
    patient_id: str
    screening_id: Optional[str] = None
    referred_by: str
    phc_id: Optional[str] = None
    doctor_id: Optional[str] = None
    status: ReferralStatusEnum
    reason: Optional[str] = None
    priority: str = "normal"
    notes: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

class ReferralUpdate(BaseModel):
    status: Optional[ReferralStatusEnum] = None
    notes: Optional[str] = None


# ── Appointment ──────────────────────────────────────────────────────────

class AppointmentCreate(BaseModel):
    patient_id: str
    doctor_id: Optional[str] = None
    phc_id: Optional[str] = None
    referral_id: Optional[str] = None
    scheduled_at: datetime
    notes: Optional[str] = None

class AppointmentResponse(BaseModel):
    id: str
    patient_id: str
    doctor_id: Optional[str] = None
    phc_id: Optional[str] = None
    referral_id: Optional[str] = None
    scheduled_at: datetime
    status: str
    notes: Optional[str] = None
    consultation_notes: Optional[str] = None
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


# ── FollowUp ─────────────────────────────────────────────────────────────

class FollowUpCreate(BaseModel):
    patient_id: str
    referral_id: Optional[str] = None
    assigned_to: Optional[str] = None
    due_date: datetime
    notes: Optional[str] = None

class FollowUpResponse(BaseModel):
    id: str
    patient_id: str
    referral_id: Optional[str] = None
    assigned_to: Optional[str] = None
    due_date: datetime
    status: str
    notes: Optional[str] = None
    completed_at: Optional[datetime] = None
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


# ── PHC ──────────────────────────────────────────────────────────────────

class PHCResponse(BaseModel):
    id: str
    name: str
    address: Optional[str] = None
    village: Optional[str] = None
    district: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    services: list = []
    phone: Optional[str] = None
    is_active: bool = True
    distance_km: Optional[float] = None  # computed field for nearby queries

    model_config = ConfigDict(from_attributes=True)


# ── Analytics ────────────────────────────────────────────────────────────

class DashboardStats(BaseModel):
    total_patients: int = 0
    total_screenings: int = 0
    active_asha_workers: int = 0
    connected_phcs: int = 0
    high_risk_cases: int = 0
    moderate_risk_cases: int = 0
    low_risk_cases: int = 0
    pending_referrals: int = 0
    followups_due: int = 0
    sync_pending: int = 0
    sync_completed: int = 0


# ── Sync ─────────────────────────────────────────────────────────────────

class SyncPushRequest(BaseModel):
    entity_type: str
    entity_id: str
    operation: str  # CREATE, UPDATE
    payload: dict
    client_timestamp: datetime

class SyncPullResponse(BaseModel):
    patients: list[PatientResponse] = []
    screenings: list[ScreeningResponse] = []
    referrals: list[ReferralResponse] = []
    last_sync: datetime


# ── Chat & Gemini AI ──────────────────────────────────────────────────────

class ChatMessageItem(BaseModel):
    role: str  # user, assistant, system, model
    content: str
    attachmentUrl: Optional[str] = None

class ChatRequest(BaseModel):
    messages: list[ChatMessageItem]
    language: str = "en"
    patient_id: Optional[str] = None

class ChatResponse(BaseModel):
    reply: str
    ai_status: str  # ONLINE, AI_UNAVAILABLE, AI_ERROR, AI_RATE_LIMIT, AI_TIMEOUT
    model_used: Optional[str] = None
    error_detail: Optional[str] = None

class ChatHealthResponse(BaseModel):
    status: str = "healthy"
    gemini_configured: bool = False
    backend_version: str = "1.0.0"


# Rebuild forward references
TokenResponse.model_rebuild()
ScreeningResponse.model_rebuild()

