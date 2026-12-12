"""
Pydantic schemas for request/response validation
"""
from pydantic import BaseModel, EmailStr, Field, ConfigDict, validator
from typing import Optional, Any
from datetime import datetime
from app.models.models import UserRole, ResumeStatus, CandidateStatus, JobStatus, SourceType


# ── Auth Schemas ──────────────────────────────────────────────────────────────
class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=100)
    full_name: str = Field(..., min_length=2, max_length=200)
    company: Optional[str] = None
    role: UserRole = UserRole.RECRUITER


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserPublic"


class UserPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: str
    full_name: str
    company: Optional[str]
    role: UserRole
    plan: str
    credits_used: int
    credits_limit: int
    created_at: datetime


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    company: Optional[str] = None


# ── Job Schemas ───────────────────────────────────────────────────────────────
class JobCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=500)
    description: Optional[str] = None
    department: Optional[str] = None
    location: Optional[str] = None
    employment_type: Optional[str] = None
    experience_min: Optional[int] = Field(None, ge=0, le=50)
    experience_max: Optional[int] = Field(None, ge=0, le=50)
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    required_skills: list[str] = []
    preferred_skills: list[str] = []
    education_required: Optional[str] = None


class JobUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    department: Optional[str] = None
    location: Optional[str] = None
    status: Optional[JobStatus] = None
    required_skills: Optional[list[str]] = None
    preferred_skills: Optional[list[str]] = None
    screening_weights: Optional[dict[str, float]] = None


class JobPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    description: Optional[str]
    department: Optional[str]
    location: Optional[str]
    employment_type: Optional[str]
    experience_min: Optional[int]
    experience_max: Optional[int]
    required_skills: Optional[list]
    preferred_skills: Optional[list]
    education_required: Optional[str]
    status: JobStatus
    created_at: datetime
    updated_at: datetime


# ── Resume Schemas ────────────────────────────────────────────────────────────
class ResumeUploadResponse(BaseModel):
    id: str
    original_filename: str
    file_size: int
    status: ResumeStatus
    created_at: datetime


class ResumeStatus_Schema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    original_filename: str
    status: ResumeStatus
    error_message: Optional[str]
    processing_time: Optional[float]
    created_at: datetime
    processed_at: Optional[datetime]


class BulkUploadResponse(BaseModel):
    total: int
    queued: int
    duplicates: int
    errors: int
    resume_ids: list[str]


# ── Candidate Schemas ─────────────────────────────────────────────────────────
class ExperienceEntry(BaseModel):
    title: Optional[str] = None
    company: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    duration_months: Optional[int] = None
    description: Optional[str] = None
    is_current: bool = False


class EducationEntry(BaseModel):
    degree: Optional[str] = None
    institution: Optional[str] = None
    field_of_study: Optional[str] = None
    start_year: Optional[int] = None
    end_year: Optional[int] = None
    cgpa: Optional[float] = None
    is_current: bool = False


class CandidatePublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    resume_id: str
    job_id: str
    full_name: Optional[str]
    email: Optional[str]
    phone: Optional[str]
    location: Optional[str]
    linkedin_url: Optional[str]
    github_url: Optional[str]
    portfolio_url: Optional[str]
    current_title: Optional[str]
    current_company: Optional[str]
    total_experience_years: Optional[float]
    highest_degree: Optional[str]
    college: Optional[str]
    graduation_year: Optional[int]
    cgpa: Optional[float]
    skills: Optional[list]
    certifications: Optional[list]
    languages: Optional[list]
    experience_entries: Optional[list]
    education_entries: Optional[list]
    projects: Optional[list]
    ai_score: Optional[float]
    skills_score: Optional[float]
    experience_score: Optional[float]
    education_score: Optional[float]
    ats_score: Optional[float]
    rank: Optional[int]
    percentile: Optional[float]
    ai_summary: Optional[str]
    skill_gaps: Optional[list]
    strengths: Optional[list]
    status: CandidateStatus
    recruiter_notes: Optional[str]
    starred: bool
    created_at: datetime


class CandidateUpdate(BaseModel):
    status: Optional[CandidateStatus] = None
    recruiter_notes: Optional[str] = None
    starred: Optional[bool] = None


class CandidateListResponse(BaseModel):
    total: int
    page: int
    page_size: int
    has_next: bool
    candidates: list[CandidatePublic]


# ── Screening / AI Schemas ────────────────────────────────────────────────────
class ScreeningQuery(BaseModel):
    natural_language_query: str = Field(..., min_length=10)
    job_id: str
    min_score: Optional[float] = Field(None, ge=0, le=100)
    weights: Optional[dict[str, float]] = None  # e.g. {"skills": 30, "experience": 25}


class ScreeningResult(BaseModel):
    job_id: str
    total_processed: int
    shortlisted_count: int
    top_5_pct: int
    top_10_pct: int
    top_25_pct: int
    processing_time: float
    criteria: dict[str, Any]


class AIQueryRequest(BaseModel):
    message: str = Field(..., min_length=5)
    job_id: Optional[str] = None
    conversation_history: list[dict] = []


class AIQueryResponse(BaseModel):
    message: str
    criteria: Optional[dict[str, Any]] = None
    suggestions: Optional[list[str]] = None


# ── Drive Schemas ─────────────────────────────────────────────────────────────
class DriveConnectRequest(BaseModel):
    folder_url: str
    job_id: Optional[str] = None


class DriveConnectionPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    folder_id: str
    folder_name: Optional[str]
    folder_url: Optional[str]
    is_active: bool
    last_synced: Optional[datetime]
    files_synced: int
    created_at: datetime


# ── WebSocket ─────────────────────────────────────────────────────────────────
class WSProgressEvent(BaseModel):
    event: str  # "progress", "done", "error"
    resume_id: str
    job_id: str
    filename: str
    progress: int  # 0-100
    stage: str  # "uploading", "parsing", "extracting", "scoring", "done"
    score: Optional[float] = None
    error: Optional[str] = None


# ── Stats ─────────────────────────────────────────────────────────────────────
class DashboardStats(BaseModel):
    total_resumes: int
    processed: int
    shortlisted: int
    rejected: int
    pending: int
    avg_score: float
    top_skills: list[dict[str, Any]]
    education_distribution: list[dict[str, Any]]
    experience_distribution: list[dict[str, Any]]
    location_distribution: list[dict[str, Any]]
    score_distribution: list[dict[str, Any]]
