"""
SQLAlchemy ORM models for ResumeIQ AI
"""
import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import (
    String, Text, Integer, Float, Boolean, DateTime,
    ForeignKey, JSON, Enum as SAEnum, Index, UniqueConstraint
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base
import enum


# ── Enums ────────────────────────────────────────────────────────────────────
class UserRole(str, enum.Enum):
    RECRUITER = "recruiter"
    HR_MANAGER = "hr_manager"
    ADMIN = "admin"


class ResumeStatus(str, enum.Enum):
    UPLOADED = "uploaded"
    QUEUED = "queued"
    PARSING = "parsing"
    PARSED = "parsed"
    SCORING = "scoring"
    DONE = "done"
    ERROR = "error"


class CandidateStatus(str, enum.Enum):
    PENDING = "pending"
    REVIEW = "review"
    SHORTLISTED = "shortlisted"
    INTERVIEW = "interview"
    REJECTED = "rejected"
    HIRED = "hired"


class JobStatus(str, enum.Enum):
    DRAFT = "draft"
    ACTIVE = "active"
    PAUSED = "paused"
    CLOSED = "closed"


class SourceType(str, enum.Enum):
    UPLOAD = "upload"
    GOOGLE_DRIVE = "google_drive"
    AWS_S3 = "aws_s3"
    DROPBOX = "dropbox"
    ONEDRIVE = "onedrive"
    EMAIL = "email"
    API = "api"


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


# ── User Model ────────────────────────────────────────────────────────────────
class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(
        UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(200), nullable=False)
    company: Mapped[Optional[str]] = mapped_column(String(200))
    role: Mapped[UserRole] = mapped_column(SAEnum(UserRole), default=UserRole.RECRUITER)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    avatar_url: Mapped[Optional[str]] = mapped_column(Text)
    plan: Mapped[str] = mapped_column(String(50), default="starter")
    credits_used: Mapped[int] = mapped_column(Integer, default=0)
    credits_limit: Mapped[int] = mapped_column(Integer, default=100)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
    last_login: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))

    # Relationships
    jobs: Mapped[list["Job"]] = relationship("Job", back_populates="owner", cascade="all, delete-orphan")
    drive_connections: Mapped[list["DriveConnection"]] = relationship("DriveConnection", back_populates="user")


# ── Job / Pipeline Model ─────────────────────────────────────────────────────
class Job(Base):
    __tablename__ = "jobs"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    owner_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text)
    department: Mapped[Optional[str]] = mapped_column(String(200))
    location: Mapped[Optional[str]] = mapped_column(String(200))
    employment_type: Mapped[Optional[str]] = mapped_column(String(100))
    experience_min: Mapped[Optional[int]] = mapped_column(Integer)
    experience_max: Mapped[Optional[int]] = mapped_column(Integer)
    salary_min: Mapped[Optional[int]] = mapped_column(Integer)
    salary_max: Mapped[Optional[int]] = mapped_column(Integer)
    required_skills: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    preferred_skills: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    education_required: Mapped[Optional[str]] = mapped_column(String(200))
    status: Mapped[JobStatus] = mapped_column(SAEnum(JobStatus), default=JobStatus.ACTIVE)
    screening_weights: Mapped[Optional[dict]] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    owner: Mapped["User"] = relationship("User", back_populates="jobs")
    resumes: Mapped[list["Resume"]] = relationship("Resume", back_populates="job", cascade="all, delete-orphan")


# ── Resume Model ──────────────────────────────────────────────────────────────
class Resume(Base):
    __tablename__ = "resumes"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    job_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("jobs.id", ondelete="CASCADE"), index=True)
    owner_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("users.id", ondelete="CASCADE"), index=True)

    # File metadata
    original_filename: Mapped[str] = mapped_column(String(500), nullable=False)
    file_path: Mapped[str] = mapped_column(Text, nullable=False)
    file_size: Mapped[int] = mapped_column(Integer)
    file_type: Mapped[str] = mapped_column(String(50))  # pdf, docx, etc
    file_hash: Mapped[Optional[str]] = mapped_column(String(64), index=True)  # SHA-256 for dedup

    # Status
    status: Mapped[ResumeStatus] = mapped_column(SAEnum(ResumeStatus), default=ResumeStatus.UPLOADED)
    error_message: Mapped[Optional[str]] = mapped_column(Text)
    processing_time: Mapped[Optional[float]] = mapped_column(Float)  # seconds

    # Source
    source: Mapped[SourceType] = mapped_column(SAEnum(SourceType), default=SourceType.UPLOAD)
    source_metadata: Mapped[Optional[dict]] = mapped_column(JSON)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    processed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))

    job: Mapped["Job"] = relationship("Job", back_populates="resumes")
    candidate: Mapped[Optional["Candidate"]] = relationship("Candidate", back_populates="resume", uselist=False)

    __table_args__ = (
        Index("idx_resume_job_status", "job_id", "status"),
        UniqueConstraint("job_id", "file_hash", name="uq_resume_job_hash"),
    )


# ── Candidate Model ───────────────────────────────────────────────────────────
class Candidate(Base):
    __tablename__ = "candidates"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    resume_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("resumes.id", ondelete="CASCADE"), unique=True, index=True)
    job_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("jobs.id", ondelete="CASCADE"), index=True)

    # Personal info
    full_name: Mapped[Optional[str]] = mapped_column(String(300))
    email: Mapped[Optional[str]] = mapped_column(String(255), index=True)
    phone: Mapped[Optional[str]] = mapped_column(String(50))
    location: Mapped[Optional[str]] = mapped_column(String(300))
    linkedin_url: Mapped[Optional[str]] = mapped_column(Text)
    github_url: Mapped[Optional[str]] = mapped_column(Text)
    portfolio_url: Mapped[Optional[str]] = mapped_column(Text)

    # Professional info
    current_title: Mapped[Optional[str]] = mapped_column(String(300))
    current_company: Mapped[Optional[str]] = mapped_column(String(300))
    total_experience_years: Mapped[Optional[float]] = mapped_column(Float)

    # Education
    highest_degree: Mapped[Optional[str]] = mapped_column(String(200))
    college: Mapped[Optional[str]] = mapped_column(String(300))
    graduation_year: Mapped[Optional[int]] = mapped_column(Integer)
    cgpa: Mapped[Optional[float]] = mapped_column(Float)

    # Extracted data
    skills: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    languages: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    certifications: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    experience_entries: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    education_entries: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    projects: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    raw_text: Mapped[Optional[str]] = mapped_column(Text)
    summary: Mapped[Optional[str]] = mapped_column(Text)

    # AI Scores (0-100)
    ai_score: Mapped[Optional[float]] = mapped_column(Float)
    skills_score: Mapped[Optional[float]] = mapped_column(Float)
    experience_score: Mapped[Optional[float]] = mapped_column(Float)
    education_score: Mapped[Optional[float]] = mapped_column(Float)
    projects_score: Mapped[Optional[float]] = mapped_column(Float)
    ats_score: Mapped[Optional[float]] = mapped_column(Float)
    location_score: Mapped[Optional[float]] = mapped_column(Float)
    certifications_score: Mapped[Optional[float]] = mapped_column(Float)
    communication_score: Mapped[Optional[float]] = mapped_column(Float)

    # Ranking
    rank: Mapped[Optional[int]] = mapped_column(Integer, index=True)
    percentile: Mapped[Optional[float]] = mapped_column(Float)  # e.g. 95 = top 5%
    ai_summary: Mapped[Optional[str]] = mapped_column(Text)
    skill_gaps: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    strengths: Mapped[Optional[list]] = mapped_column(JSON, default=list)

    # Status
    status: Mapped[CandidateStatus] = mapped_column(SAEnum(CandidateStatus), default=CandidateStatus.PENDING)
    recruiter_notes: Mapped[Optional[str]] = mapped_column(Text)
    starred: Mapped[bool] = mapped_column(Boolean, default=False)

    # Embedding for vector search
    embedding: Mapped[Optional[list]] = mapped_column(JSON)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    resume: Mapped["Resume"] = relationship("Resume", back_populates="candidate")

    __table_args__ = (
        Index("idx_candidate_job_score", "job_id", "ai_score"),
        Index("idx_candidate_job_status", "job_id", "status"),
    )


# ── Google Drive Connection ───────────────────────────────────────────────────
class DriveConnection(Base):
    __tablename__ = "drive_connections"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    job_id: Mapped[Optional[str]] = mapped_column(UUID(as_uuid=False), ForeignKey("jobs.id", ondelete="SET NULL"))
    folder_id: Mapped[str] = mapped_column(String(200), nullable=False)
    folder_name: Mapped[Optional[str]] = mapped_column(String(500))
    folder_url: Mapped[Optional[str]] = mapped_column(Text)
    access_token: Mapped[str] = mapped_column(Text, nullable=False)
    refresh_token: Mapped[Optional[str]] = mapped_column(Text)
    token_expiry: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    last_synced: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    files_synced: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user: Mapped["User"] = relationship("User", back_populates="drive_connections")
