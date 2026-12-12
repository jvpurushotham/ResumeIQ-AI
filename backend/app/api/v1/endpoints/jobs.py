"""
Jobs / Pipeline management endpoints.
"""
import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.models import Job, Resume, Candidate, JobStatus, CandidateStatus
from app.schemas.schemas import JobCreate, JobUpdate, JobPublic

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/jobs", tags=["Jobs"])


@router.post("/", response_model=JobPublic, status_code=status.HTTP_201_CREATED)
async def create_job(
    payload: JobCreate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Create a new job hiring pipeline."""
    job = Job(
        owner_id=user_id,
        **payload.model_dump(),
    )
    db.add(job)
    await db.flush()
    return JobPublic.model_validate(job)


@router.get("/", summary="List all jobs for the authenticated user")
async def list_jobs(
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """List all jobs with resume/candidate counts."""
    query = select(Job).where(Job.owner_id == user_id)
    if status:
        query = query.where(Job.status == status)

    total = (await db.execute(
        select(func.count()).select_from(Job).where(Job.owner_id == user_id)
    )).scalar()

    query = query.order_by(desc(Job.created_at)).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    jobs = result.scalars().all()

    # Get resume counts per job
    job_ids = [j.id for j in jobs]
    resume_counts = {}
    shortlist_counts = {}

    if job_ids:
        rc = await db.execute(
            select(Resume.job_id, func.count(Resume.id))
            .where(Resume.job_id.in_(job_ids))
            .group_by(Resume.job_id)
        )
        resume_counts = dict(rc.all())

        sc = await db.execute(
            select(Candidate.job_id, func.count(Candidate.id))
            .where(
                Candidate.job_id.in_(job_ids),
                Candidate.status == CandidateStatus.SHORTLISTED,
            )
            .group_by(Candidate.job_id)
        )
        shortlist_counts = dict(sc.all())

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "has_next": (page * page_size) < total,
        "jobs": [
            {
                **JobPublic.model_validate(j).model_dump(),
                "resume_count": resume_counts.get(j.id, 0),
                "shortlisted_count": shortlist_counts.get(j.id, 0),
            }
            for j in jobs
        ],
    }


@router.get("/{job_id}", response_model=JobPublic)
async def get_job(
    job_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Job).where(Job.id == job_id, Job.owner_id == user_id)
    )
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return JobPublic.model_validate(job)


@router.patch("/{job_id}", response_model=JobPublic)
async def update_job(
    job_id: str,
    payload: JobUpdate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Job).where(Job.id == job_id, Job.owner_id == user_id)
    )
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(job, field, value)

    await db.flush()
    return JobPublic.model_validate(job)


@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_job(
    job_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Job).where(Job.id == job_id, Job.owner_id == user_id)
    )
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    await db.delete(job)
