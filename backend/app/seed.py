"""Demo data seeding — fictional patients, PHCs, workers, and screenings."""
import random
from datetime import datetime, timedelta, timezone
from app.models import (
    User, UserRole, Patient, Sex, PHC, Screening, RiskAssessment, RiskLevel,
    Referral, ReferralStatus, Appointment, AppointmentStatus, FollowUp, 
    FollowUpStatus, HealthWorkerAssignment, AuditLog
)
from app.auth import hash_password
from app.risk_engine import run_full_assessment
from app.database import async_session
import uuid


def _id():
    return str(uuid.uuid4())

def _now(days_ago=0):
    return datetime.now(timezone.utc) - timedelta(days=days_ago)


async def seed_demo_data():
    """Seed database with realistic demo data. All data is fictional."""
    async with async_session() as db:
        # Check if already seeded
        from sqlalchemy import select, func
        count = await db.scalar(select(func.count()).select_from(User))
        if count and count > 0:
            print("Database already seeded, skipping.")
            return
        
        print("🌱 Seeding demo data...")
        
        # ── PHCs ─────────────────────────────────────────────────────
        phc_ids = [_id() for _ in range(4)]
        phcs = [
            PHC(id=phc_ids[0], name="Kalyani PHC", address="Main Road, Kalyani",
                village="Kalyani", district="Nadia", latitude=22.975, longitude=88.434,
                services=["General Medicine", "BP Screening", "Diabetes Screening", "Maternal Health"],
                phone="033-2582-1234"),
            PHC(id=phc_ids[1], name="Shantipur Health Center", address="Station Road, Shantipur",
                village="Shantipur", district="Nadia", latitude=23.250, longitude=88.433,
                services=["General Medicine", "BP Screening", "Lab Tests"],
                phone="033-2582-5678"),
            PHC(id=phc_ids[2], name="Chakdaha Community Health", address="NH-34, Chakdaha",
                village="Chakdaha", district="Nadia", latitude=23.078, longitude=88.523,
                services=["General Medicine", "Diabetes Screening", "Anemia Screening", "Child Health"],
                phone="033-2583-9012"),
            PHC(id=phc_ids[3], name="Ranaghat Sub-District Hospital", address="Hospital Road, Ranaghat",
                village="Ranaghat", district="Nadia", latitude=23.176, longitude=88.563,
                services=["General Medicine", "Cardiology", "BP Screening", "Diabetes Screening", "Lab Tests", "Emergency"],
                phone="033-2584-3456"),
        ]
        db.add_all(phcs)
        
        # ── Users ────────────────────────────────────────────────────
        admin_id = _id()
        doctor1_id = _id()
        doctor2_id = _id()
        asha1_id = _id()
        asha2_id = _id()
        dist_officer_id = _id()
        patient_user_id = _id()
        
        pw = hash_password("demo123")
        
        users = [
            User(id=admin_id, name="Admin User", email="admin@swasthyasetu.in",
                 password_hash=pw, role=UserRole.SYSTEM_ADMIN, district="Nadia", language="en"),
            User(id=dist_officer_id, name="Dr. Ananya Mukherjee", email="officer@swasthyasetu.in",
                 password_hash=pw, role=UserRole.DISTRICT_OFFICER, district="Nadia", language="en"),
            User(id=doctor1_id, name="Dr. Amit Sharma", email="doctor@swasthyasetu.in",
                 password_hash=pw, role=UserRole.DOCTOR, phc_id=phc_ids[0],
                 district="Nadia", language="en"),
            User(id=doctor2_id, name="Dr. Priya Sen", email="doctor2@swasthyasetu.in",
                 password_hash=pw, role=UserRole.DOCTOR, phc_id=phc_ids[3],
                 district="Nadia", language="en"),
            User(id=asha1_id, name="Sunita Devi", email="asha@swasthyasetu.in",
                 password_hash=pw, role=UserRole.ASHA, village="Kalyani",
                 district="Nadia", phc_id=phc_ids[0], language="hi"),
            User(id=asha2_id, name="Meera Biswas", email="asha2@swasthyasetu.in",
                 password_hash=pw, role=UserRole.ASHA, village="Shantipur",
                 district="Nadia", phc_id=phc_ids[1], language="bn"),
            User(id=patient_user_id, name="Gita Devi", email="patient@swasthyasetu.in",
                 password_hash=pw, role=UserRole.PATIENT, village="Kalyani",
                 district="Nadia", language="hi"),
        ]
        db.add_all(users)
        
        # ── Patients ─────────────────────────────────────────────────
        p1_id, p2_id, p3_id, p4_id, p5_id, p6_id = [_id() for _ in range(6)]
        
        patients = [
            Patient(id=p1_id, patient_code="P-1001", name="Gita Devi", age=52,
                    sex=Sex.FEMALE, village="Kalyani", district="Nadia", phone="9876543210",
                    language="hi", registered_by=asha1_id,
                    family_history={"diabetes": True, "hypertension": True},
                    lifestyle={"physical_activity": "low", "smoking": False, "diet": "normal", "alcohol": False},
                    consent_given=True, created_at=_now(30)),
            Patient(id=p2_id, patient_code="P-1002", name="Ramesh Das", age=58,
                    sex=Sex.MALE, village="Shantipur", district="Nadia", phone="9876543211",
                    language="bn", registered_by=asha2_id,
                    family_history={"diabetes": True, "heart_disease": True},
                    lifestyle={"physical_activity": "low", "smoking": True, "diet": "unhealthy", "alcohol": True},
                    consent_given=True, created_at=_now(45)),
            Patient(id=p3_id, patient_code="P-1003", name="Abdul Rahman", age=44,
                    sex=Sex.MALE, village="Chakdaha", district="Nadia", phone="9876543212",
                    language="en", registered_by=asha1_id,
                    family_history={"diabetes": False, "hypertension": False},
                    lifestyle={"physical_activity": "moderate", "smoking": False, "diet": "normal"},
                    consent_given=True, created_at=_now(20)),
            Patient(id=p4_id, patient_code="P-1004", name="Lakshmi Rani", age=35,
                    sex=Sex.FEMALE, village="Kalyani", district="Nadia",
                    language="bn", registered_by=asha1_id,
                    family_history={"anemia": True},
                    lifestyle={"physical_activity": "moderate", "diet": "vegetarian"},
                    consent_given=True, created_at=_now(15)),
            Patient(id=p5_id, patient_code="P-1005", name="Suresh Mondal", age=67,
                    sex=Sex.MALE, village="Ranaghat", district="Nadia", phone="9876543214",
                    language="bn", registered_by=asha2_id,
                    family_history={"hypertension": True, "heart_disease": True, "diabetes": True},
                    lifestyle={"physical_activity": "low", "smoking": True, "diet": "unhealthy"},
                    consent_given=True, created_at=_now(60)),
            Patient(id=p6_id, patient_code="P-1006", name="Anita Ghosh", age=28,
                    sex=Sex.FEMALE, village="Shantipur", district="Nadia",
                    language="hi", registered_by=asha2_id,
                    family_history={},
                    lifestyle={"physical_activity": "high", "diet": "healthy"},
                    consent_given=True, created_at=_now(10)),
        ]
        db.add_all(patients)
        
        # ── Worker Assignments ───────────────────────────────────────
        assignments = [
            HealthWorkerAssignment(user_id=asha1_id, patient_id=p1_id),
            HealthWorkerAssignment(user_id=asha1_id, patient_id=p3_id),
            HealthWorkerAssignment(user_id=asha1_id, patient_id=p4_id),
            HealthWorkerAssignment(user_id=asha2_id, patient_id=p2_id),
            HealthWorkerAssignment(user_id=asha2_id, patient_id=p5_id),
            HealthWorkerAssignment(user_id=asha2_id, patient_id=p6_id),
        ]
        db.add_all(assignments)
        
        # ── Screenings with risk assessments ─────────────────────────
        # Gita Devi — HIGH RISK (the demo patient)
        s1_id = _id()
        s1 = Screening(
            id=s1_id, patient_id=p1_id, screened_by=asha1_id,
            vitals={"systolic_bp": 158, "diastolic_bp": 96, "heart_rate": 88, 
                    "spo2": 96, "weight": 72, "height": 165, "blood_glucose": 148, "bmi": 26.4},
            symptoms=["frequent_urination", "fatigue", "blurred_vision"],
            lab_values={},
            lifestyle={"physical_activity": "low", "smoking": False, "diet": "normal"},
            family_history={"diabetes": True, "hypertension": True},
            screening_mode="manual", created_at=_now(2),
        )
        db.add(s1)
        
        # Run risk engine on Gita's data
        result = run_full_assessment(
            s1.vitals, s1.symptoms, s1.lab_values, s1.lifestyle, s1.family_history,
            age=52, sex="FEMALE"
        )
        for a in result["assessments"]:
            ra = RiskAssessment(
                id=_id(), screening_id=s1_id, patient_id=p1_id,
                condition=a["condition"],
                risk_level=RiskLevel(a["risk_level"]),
                risk_score=a["risk_score"],
                top_factors=a["top_factors"],
                recommended_action=a["recommended_action"],
                confidence_note=a["confidence_note"],
                model_version=a["model_version"],
                created_at=_now(2),
            )
            db.add(ra)
        
        # Ramesh Das — HIGH RISK
        s2_id = _id()
        s2 = Screening(
            id=s2_id, patient_id=p2_id, screened_by=asha2_id,
            vitals={"systolic_bp": 165, "diastolic_bp": 102, "heart_rate": 92,
                    "weight": 85, "height": 170, "blood_glucose": 178, "bmi": 29.4},
            symptoms=["headache", "fatigue", "chest_tightness"],
            lab_values={"hemoglobin": 12.5},
            lifestyle={"physical_activity": "low", "smoking": True, "diet": "unhealthy"},
            family_history={"diabetes": True, "heart_disease": True},
            screening_mode="voice", created_at=_now(5),
        )
        db.add(s2)
        
        result2 = run_full_assessment(
            s2.vitals, s2.symptoms, s2.lab_values, s2.lifestyle, s2.family_history,
            age=58, sex="MALE"
        )
        for a in result2["assessments"]:
            db.add(RiskAssessment(
                id=_id(), screening_id=s2_id, patient_id=p2_id,
                condition=a["condition"], risk_level=RiskLevel(a["risk_level"]),
                risk_score=a["risk_score"], top_factors=a["top_factors"],
                recommended_action=a["recommended_action"],
                confidence_note=a["confidence_note"], model_version=a["model_version"],
                created_at=_now(5),
            ))
        
        # Abdul Rahman — LOW RISK 
        s3_id = _id()
        s3 = Screening(
            id=s3_id, patient_id=p3_id, screened_by=asha1_id,
            vitals={"systolic_bp": 118, "diastolic_bp": 76, "heart_rate": 72,
                    "spo2": 98, "weight": 68, "height": 172, "blood_glucose": 92, "bmi": 23.0},
            symptoms=[], lab_values={"hemoglobin": 14.2},
            lifestyle={"physical_activity": "moderate", "diet": "normal"},
            family_history={},
            screening_mode="manual", created_at=_now(3),
        )
        db.add(s3)
        
        result3 = run_full_assessment(
            s3.vitals, s3.symptoms, s3.lab_values, s3.lifestyle, s3.family_history,
            age=44, sex="MALE"
        )
        for a in result3["assessments"]:
            db.add(RiskAssessment(
                id=_id(), screening_id=s3_id, patient_id=p3_id,
                condition=a["condition"], risk_level=RiskLevel(a["risk_level"]),
                risk_score=a["risk_score"], top_factors=a["top_factors"],
                recommended_action=a["recommended_action"],
                confidence_note=a["confidence_note"], model_version=a["model_version"],
                created_at=_now(3),
            ))
        
        # Lakshmi Rani — MODERATE (anemia risk)
        s4_id = _id()
        db.add(Screening(
            id=s4_id, patient_id=p4_id, screened_by=asha1_id,
            vitals={"systolic_bp": 110, "diastolic_bp": 70, "heart_rate": 105,
                    "spo2": 94, "weight": 52, "height": 158, "bmi": 20.8},
            symptoms=["fatigue", "dizziness", "weakness"],
            lab_values={"hemoglobin": 9.5},
            lifestyle={"physical_activity": "moderate", "diet": "vegetarian"},
            family_history={"anemia": True},
            screening_mode="manual", created_at=_now(7),
        ))
        
        # Suresh Mondal — HIGH RISK (multiple conditions)
        s5_id = _id()
        db.add(Screening(
            id=s5_id, patient_id=p5_id, screened_by=asha2_id,
            vitals={"systolic_bp": 172, "diastolic_bp": 108, "heart_rate": 98,
                    "weight": 90, "height": 168, "blood_glucose": 210, "bmi": 31.9},
            symptoms=["chest_pain", "breathlessness", "frequent_urination"],
            lab_values={},
            lifestyle={"physical_activity": "low", "smoking": True, "diet": "unhealthy", "alcohol": True},
            family_history={"hypertension": True, "heart_disease": True, "diabetes": True},
            screening_mode="manual", created_at=_now(1),
        ))
        
        # Anita Ghosh — LOW RISK
        s6_id = _id()
        db.add(Screening(
            id=s6_id, patient_id=p6_id, screened_by=asha2_id,
            vitals={"systolic_bp": 112, "diastolic_bp": 72, "heart_rate": 68,
                    "spo2": 99, "weight": 55, "height": 160, "blood_glucose": 88, "bmi": 21.5},
            symptoms=[], lab_values={"hemoglobin": 13.0},
            lifestyle={"physical_activity": "high", "diet": "healthy"},
            family_history={},
            screening_mode="manual", created_at=_now(8),
        ))
        
        # ── Referrals ────────────────────────────────────────────────
        ref1_id = _id()
        referrals = [
            Referral(id=ref1_id, patient_id=p1_id, screening_id=s1_id,
                     referred_by=asha1_id, phc_id=phc_ids[0], doctor_id=doctor1_id,
                     status=ReferralStatus.APPOINTMENT_BOOKED,
                     reason="High risk for diabetes and hypertension — elevated BP (158/96), glucose (148), family history",
                     priority="urgent", created_at=_now(2)),
            Referral(id=_id(), patient_id=p2_id, screening_id=s2_id,
                     referred_by=asha2_id, phc_id=phc_ids[3], doctor_id=doctor2_id,
                     status=ReferralStatus.SENT,
                     reason="High risk for multiple conditions — elevated BP (165/102), glucose (178), smoker with family history of heart disease",
                     priority="urgent", created_at=_now(5)),
            Referral(id=_id(), patient_id=p5_id, screening_id=s5_id,
                     referred_by=asha2_id, phc_id=phc_ids[3], doctor_id=doctor2_id,
                     status=ReferralStatus.CREATED,
                     reason="Multiple high-risk indicators — BP crisis range, glucose >200, smoker, family history",
                     priority="urgent", created_at=_now(1)),
        ]
        db.add_all(referrals)
        
        # ── Appointments ─────────────────────────────────────────────
        db.add(Appointment(
            patient_id=p1_id, doctor_id=doctor1_id, phc_id=phc_ids[0], referral_id=ref1_id,
            scheduled_at=_now(-1),  # tomorrow
            status=AppointmentStatus.SCHEDULED,
            notes="Follow-up on diabetes and hypertension screening",
        ))
        
        # ── Follow-ups ───────────────────────────────────────────────
        db.add_all([
            FollowUp(patient_id=p1_id, referral_id=ref1_id, assigned_to=asha1_id,
                     due_date=_now(-7), status=FollowUpStatus.PENDING,
                     notes="Check if patient visited PHC. Recheck BP and glucose."),
            FollowUp(patient_id=p2_id, assigned_to=asha2_id,
                     due_date=_now(-3), status=FollowUpStatus.PENDING,
                     notes="Ensure referral accepted. Remind about appointment."),
        ])
        
        # ── Audit logs ───────────────────────────────────────────────
        db.add_all([
            AuditLog(actor_id=asha1_id, action="PATIENT_REGISTERED", 
                     resource_type="Patient", resource_id=p1_id, created_at=_now(30)),
            AuditLog(actor_id=asha1_id, action="SCREENING_COMPLETED",
                     resource_type="Screening", resource_id=s1_id, created_at=_now(2)),
            AuditLog(actor_id=asha1_id, action="REFERRAL_CREATED",
                     resource_type="Referral", resource_id=ref1_id, created_at=_now(2)),
        ])
        
        await db.commit()
        print("✅ Demo data seeded successfully!")
        print(f"   • {len(phcs)} PHCs")
        print(f"   • {len(users)} Users (password: demo123)")
        print(f"   • {len(patients)} Patients")
        print(f"   • 6 Screenings with risk assessments")
        print(f"   • {len(referrals)} Referrals")
        print()
        print("📋 Demo login credentials:")
        print("   Admin:    admin@swasthyasetu.in / demo123")
        print("   Doctor:   doctor@swasthyasetu.in / demo123")
        print("   ASHA:     asha@swasthyasetu.in / demo123")
        print("   Patient:  patient@swasthyasetu.in / demo123")
        print("   Officer:  officer@swasthyasetu.in / demo123")
