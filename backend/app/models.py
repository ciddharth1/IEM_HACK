"""SQLAlchemy ORM models for SwasthyaSetu AI."""
import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Integer, Float, Boolean, Text, DateTime, 
    ForeignKey, Enum as SAEnum, JSON, Index
)
from sqlalchemy.orm import relationship
from app.database import Base
import enum


def gen_uuid():
    return str(uuid.uuid4())

def utcnow():
    return datetime.now(timezone.utc)


# ── Enums ────────────────────────────────────────────────────────────────

class UserRole(str, enum.Enum):
    SYSTEM_ADMIN = "SYSTEM_ADMIN"
    DISTRICT_OFFICER = "DISTRICT_OFFICER"
    PHC_ADMIN = "PHC_ADMIN"
    DOCTOR = "DOCTOR"
    ASHA = "ASHA"
    ANM = "ANM"
    PATIENT = "PATIENT"

class Sex(str, enum.Enum):
    MALE = "MALE"
    FEMALE = "FEMALE"
    OTHER = "OTHER"

class RiskLevel(str, enum.Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"

class ReferralStatus(str, enum.Enum):
    CREATED = "CREATED"
    SENT = "SENT"
    ACCEPTED = "ACCEPTED"
    APPOINTMENT_BOOKED = "APPOINTMENT_BOOKED"
    CONSULTATION_COMPLETED = "CONSULTATION_COMPLETED"
    FOLLOWUP_REQUIRED = "FOLLOWUP_REQUIRED"
    COMPLETED = "COMPLETED"
    MISSED = "MISSED"

class AppointmentStatus(str, enum.Enum):
    SCHEDULED = "SCHEDULED"
    CONFIRMED = "CONFIRMED"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"
    MISSED = "MISSED"

class FollowUpStatus(str, enum.Enum):
    PENDING = "PENDING"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    MISSED = "MISSED"

class SyncStatus(str, enum.Enum):
    PENDING = "PENDING"
    SYNCING = "SYNCING"
    SYNCED = "SYNCED"
    FAILED = "FAILED"


# ── Models ───────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"
    
    id = Column(String, primary_key=True, default=gen_uuid)
    name = Column(String(200), nullable=False)
    email = Column(String(200), unique=True, nullable=False)
    phone = Column(String(20))
    password_hash = Column(String(200), nullable=False)
    role = Column(SAEnum(UserRole), nullable=False)
    phc_id = Column(String, ForeignKey("phcs.id"), nullable=True)
    village = Column(String(200))
    district = Column(String(200))
    language = Column(String(10), default="en")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)
    
    # Relationships
    phc = relationship("PHC", back_populates="staff")
    assignments = relationship("HealthWorkerAssignment", back_populates="worker", foreign_keys="HealthWorkerAssignment.user_id")
    audit_logs = relationship("AuditLog", back_populates="actor")


class PHC(Base):
    __tablename__ = "phcs"
    
    id = Column(String, primary_key=True, default=gen_uuid)
    name = Column(String(300), nullable=False)
    address = Column(Text)
    village = Column(String(200))
    district = Column(String(200))
    state = Column(String(200), default="West Bengal")
    latitude = Column(Float)
    longitude = Column(Float)
    services = Column(JSON, default=list)
    phone = Column(String(20))
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)
    
    # Relationships
    staff = relationship("User", back_populates="phc")
    referrals = relationship("Referral", back_populates="phc")
    appointments = relationship("Appointment", back_populates="phc")


class Patient(Base):
    __tablename__ = "patients"
    
    id = Column(String, primary_key=True, default=gen_uuid)
    patient_code = Column(String(20), unique=True, nullable=False)
    name = Column(String(200), nullable=False)
    age = Column(Integer)
    sex = Column(SAEnum(Sex))
    village = Column(String(200))
    district = Column(String(200))
    phone = Column(String(20))
    emergency_contact = Column(String(20))
    language = Column(String(10), default="en")
    family_history = Column(JSON, default=dict)
    lifestyle = Column(JSON, default=dict)
    consent_given = Column(Boolean, default=False)
    registered_by = Column(String, ForeignKey("users.id"))
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)
    sync_version = Column(Integer, default=1)
    
    # Relationships
    screenings = relationship("Screening", back_populates="patient", order_by="Screening.created_at.desc()")
    referrals = relationship("Referral", back_populates="patient")
    appointments = relationship("Appointment", back_populates="patient")
    followups = relationship("FollowUp", back_populates="patient")
    worker_assignments = relationship("HealthWorkerAssignment", back_populates="patient")
    
    __table_args__ = (
        Index("idx_patient_code", "patient_code"),
        Index("idx_patient_village", "village"),
    )


class Screening(Base):
    __tablename__ = "screenings"
    
    id = Column(String, primary_key=True, default=gen_uuid)
    patient_id = Column(String, ForeignKey("patients.id"), nullable=False)
    screened_by = Column(String, ForeignKey("users.id"), nullable=False)
    
    # Vitals (JSONB-like)
    vitals = Column(JSON, default=dict)
    # Symptoms list
    symptoms = Column(JSON, default=list)
    # Lab/screening values
    lab_values = Column(JSON, default=dict)
    # Lifestyle snapshot at screening time
    lifestyle = Column(JSON, default=dict)
    # Family history snapshot
    family_history = Column(JSON, default=dict)
    
    screening_mode = Column(String(20), default="manual")  # manual, voice, ocr
    is_offline = Column(Boolean, default=False)
    notes = Column(Text)
    created_at = Column(DateTime, default=utcnow)
    sync_version = Column(Integer, default=1)
    
    # Relationships
    patient = relationship("Patient", back_populates="screenings")
    screener = relationship("User")
    risk_assessments = relationship("RiskAssessment", back_populates="screening")
    
    __table_args__ = (
        Index("idx_screening_patient", "patient_id"),
        Index("idx_screening_date", "created_at"),
    )


class RiskAssessment(Base):
    __tablename__ = "risk_assessments"
    
    id = Column(String, primary_key=True, default=gen_uuid)
    screening_id = Column(String, ForeignKey("screenings.id"), nullable=False)
    patient_id = Column(String, ForeignKey("patients.id"), nullable=False)
    
    condition = Column(String(50), nullable=False)  # diabetes, hypertension, cvd, anemia
    risk_level = Column(SAEnum(RiskLevel), nullable=False)
    risk_score = Column(Float)
    top_factors = Column(JSON, default=list)
    recommended_action = Column(String(100))
    confidence_note = Column(Text)
    model_version = Column(String(50))
    is_emergency = Column(Boolean, default=False)
    
    created_at = Column(DateTime, default=utcnow)
    
    # Relationships
    screening = relationship("Screening", back_populates="risk_assessments")
    patient = relationship("Patient")
    
    __table_args__ = (
        Index("idx_risk_patient", "patient_id"),
        Index("idx_risk_condition", "condition"),
    )


class Referral(Base):
    __tablename__ = "referrals"
    
    id = Column(String, primary_key=True, default=gen_uuid)
    patient_id = Column(String, ForeignKey("patients.id"), nullable=False)
    screening_id = Column(String, ForeignKey("screenings.id"))
    referred_by = Column(String, ForeignKey("users.id"), nullable=False)
    phc_id = Column(String, ForeignKey("phcs.id"))
    doctor_id = Column(String, ForeignKey("users.id"))
    
    status = Column(SAEnum(ReferralStatus), default=ReferralStatus.CREATED)
    reason = Column(Text)
    priority = Column(String(20), default="normal")  # normal, urgent
    notes = Column(Text)
    
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)
    sync_version = Column(Integer, default=1)
    
    # Relationships
    patient = relationship("Patient", back_populates="referrals")
    phc = relationship("PHC", back_populates="referrals")
    referrer = relationship("User", foreign_keys=[referred_by])
    doctor = relationship("User", foreign_keys=[doctor_id])
    appointment = relationship("Appointment", back_populates="referral", uselist=False)
    followups = relationship("FollowUp", back_populates="referral")
    
    __table_args__ = (
        Index("idx_referral_status", "status"),
        Index("idx_referral_patient", "patient_id"),
    )


class Appointment(Base):
    __tablename__ = "appointments"
    
    id = Column(String, primary_key=True, default=gen_uuid)
    patient_id = Column(String, ForeignKey("patients.id"), nullable=False)
    doctor_id = Column(String, ForeignKey("users.id"))
    phc_id = Column(String, ForeignKey("phcs.id"))
    referral_id = Column(String, ForeignKey("referrals.id"))
    
    scheduled_at = Column(DateTime, nullable=False)
    status = Column(SAEnum(AppointmentStatus), default=AppointmentStatus.SCHEDULED)
    notes = Column(Text)
    consultation_notes = Column(Text)
    
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)
    
    # Relationships
    patient = relationship("Patient", back_populates="appointments")
    doctor = relationship("User")
    phc = relationship("PHC", back_populates="appointments")
    referral = relationship("Referral", back_populates="appointment")


class FollowUp(Base):
    __tablename__ = "followups"
    
    id = Column(String, primary_key=True, default=gen_uuid)
    patient_id = Column(String, ForeignKey("patients.id"), nullable=False)
    referral_id = Column(String, ForeignKey("referrals.id"))
    assigned_to = Column(String, ForeignKey("users.id"))
    
    due_date = Column(DateTime, nullable=False)
    status = Column(SAEnum(FollowUpStatus), default=FollowUpStatus.PENDING)
    notes = Column(Text)
    completed_at = Column(DateTime)
    
    created_at = Column(DateTime, default=utcnow)
    
    # Relationships
    patient = relationship("Patient", back_populates="followups")
    referral = relationship("Referral", back_populates="followups")
    assignee = relationship("User")


class HealthWorkerAssignment(Base):
    __tablename__ = "health_worker_assignments"
    
    id = Column(String, primary_key=True, default=gen_uuid)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    patient_id = Column(String, ForeignKey("patients.id"), nullable=False)
    assigned_at = Column(DateTime, default=utcnow)
    
    worker = relationship("User", back_populates="assignments", foreign_keys=[user_id])
    patient = relationship("Patient", back_populates="worker_assignments")


class AuditLog(Base):
    __tablename__ = "audit_logs"
    
    id = Column(String, primary_key=True, default=gen_uuid)
    actor_id = Column(String, ForeignKey("users.id"))
    action = Column(String(100), nullable=False)
    resource_type = Column(String(50))
    resource_id = Column(String)
    metadata_ = Column("metadata", JSON, default=dict)
    ip_address = Column(String(50))
    created_at = Column(DateTime, default=utcnow)
    
    actor = relationship("User", back_populates="audit_logs")
    
    __table_args__ = (
        Index("idx_audit_actor", "actor_id"),
        Index("idx_audit_date", "created_at"),
    )


class SyncQueue(Base):
    __tablename__ = "sync_queue"
    
    id = Column(String, primary_key=True, default=gen_uuid)
    device_user_id = Column(String, ForeignKey("users.id"))
    entity_type = Column(String(50), nullable=False)
    entity_id = Column(String, nullable=False)
    operation = Column(String(20), nullable=False)  # CREATE, UPDATE, DELETE
    payload = Column(JSON)
    sync_status = Column(SAEnum(SyncStatus), default=SyncStatus.PENDING)
    retry_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=utcnow)
    synced_at = Column(DateTime)
    
    __table_args__ = (
        Index("idx_sync_status", "sync_status"),
        Index("idx_sync_user", "device_user_id"),
    )


class Notification(Base):
    __tablename__ = "notifications"
    
    id = Column(String, primary_key=True, default=gen_uuid)
    user_id = Column(String, ForeignKey("users.id"))
    title = Column(String(200))
    message = Column(Text)
    type = Column(String(50))  # alert, info, warning
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utcnow)
