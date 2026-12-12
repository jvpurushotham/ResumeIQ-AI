"""
Candidate listing, filtering, scoring, and management endpoints.
"""
import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc, asc, or_

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.models import Candidate, Resume, Job, CandidateStatus
from app.schemas.schemas import (
    CandidatePublic, CandidateUpdate, CandidateListResponse, DashboardStats
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/candidates", tags=["Candidates"])


@router.get(
    "/job/{job_id}",
    response_model=CandidateListResponse,
    summary="List and filter candidates for a job",
)
async def list_candidates(
    job_id: str,
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None, description="Search name, email, skills"),
    min_score: Optional[float] = Query(None, ge=0, le=100),
    max_score: Optional[float] = Query(None, ge=0, le=100),
    location: Optional[str] = Query(None),
    min_exp: Optional[float] = Query(None),
    max_exp: Optional[float] = Query(None),
    degree: Optional[str] = Query(None),
    starred: Optional[bool] = Query(None),
    sort_by: str = Query("ai_score", regex="^(ai_score|full_name|created_at|total_experience_years)$"),
    sort_dir: str = Query("desc", regex="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    List candidates for a job with full filtering, search, and sorting.
    """
    # Verify job ownership
    job_result = await db.execute(
        select(Job).where(Job.id == job_id, Job.owner_id == user_id)
    )
    if not job_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Job not found")

    # Build base query
    query = select(Candidate).where(Candidate.job_id == job_id)

    # Apply filters
    if status:
        query = query.where(Candidate.status == status)
    if min_score is not None:
        query = query.where(Candidate.ai_score >= min_score)
    if max_score is not None:
        query = query.where(Candidate.ai_score <= max_score)
    if location:
        query = query.where(Candidate.location.ilike(f"%{location}%"))
    if min_exp is not None:
        query = query.where(Candidate.total_experience_years >= min_exp)
    if max_exp is not None:
        query = query.where(Candidate.total_experience_years <= max_exp)
    if degree:
        query = query.where(Candidate.highest_degree.ilike(f"%{degree}%"))
    if starred is not None:
        query = query.where(Candidate.starred == starred)

    # Search
    if search:
        search_term = f"%{search}%"
        query = query.where(
            or_(
                Candidate.full_name.ilike(search_term),
                Candidate.email.ilike(search_term),
                Candidate.current_title.ilike(search_term),
                Candidate.current_company.ilike(search_term),
                Candidate.college.ilike(search_term),
            )
        )

    # Total count
    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar()

    # Sorting
    sort_col = getattr(Candidate, sort_by)
    sort_fn = desc if sort_dir == "desc" else asc
    query = query.order_by(sort_fn(sort_col))

    # Pagination
    query = query.offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    candidates = result.scalars().all()

    return CandidateListResponse(
        total=total,
        page=page,
        page_size=page_size,
        has_next=(page * page_size) < total,
        candidates=[CandidatePublic.model_validate(c) for c in candidates],
    )


@router.get(
    "/{candidate_id}",
    response_model=CandidatePublic,
    summary="Get full candidate profile",
)
async def get_candidate(
    candidate_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Get complete candidate profile including all extracted data and scores."""
    result = await db.execute(
        select(Candidate)
        .join(Job, Candidate.job_id == Job.id)
        .where(Candidate.id == candidate_id, Job.owner_id == user_id)
    )
    candidate = result.scalar_one_or_none()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return CandidatePublic.model_validate(candidate)


@router.patch(
    "/{candidate_id}",
    response_model=CandidatePublic,
    summary="Update candidate status or notes",
)
async def update_candidate(
    candidate_id: str,
    payload: CandidateUpdate,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Update candidate status, recruiter notes, or starred flag."""
    result = await db.execute(
        select(Candidate)
        .join(Job, Candidate.job_id == Job.id)
        .where(Candidate.id == candidate_id, Job.owner_id == user_id)
    )
    candidate = result.scalar_one_or_none()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    if payload.status is not None:
        candidate.status = payload.status
    if payload.recruiter_notes is not None:
        candidate.recruiter_notes = payload.recruiter_notes
    if payload.starred is not None:
        candidate.starred = payload.starred

    await db.flush()
    return CandidatePublic.model_validate(candidate)


@router.post(
    "/bulk-status",
    summary="Bulk update candidate statuses",
)
async def bulk_update_status(
    candidate_ids: list[str],
    new_status: CandidateStatus,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Bulk shortlist, reject, or update multiple candidates at once."""
    result = await db.execute(
        select(Candidate)
        .join(Job, Candidate.job_id == Job.id)
        .where(Candidate.id.in_(candidate_ids), Job.owner_id == user_id)
    )
    candidates = result.scalars().all()

    updated = 0
    for candidate in candidates:
        candidate.status = new_status
        updated += 1

    return {"updated": updated, "status": new_status}


@router.get(
    "/job/{job_id}/stats",
    response_model=DashboardStats,
    summary="Get aggregated stats for a job's candidates",
)
async def get_job_stats(
    job_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Return dashboard statistics for a specific job pipeline."""
    # Verify job
    job_result = await db.execute(
        select(Job).where(Job.id == job_id, Job.owner_id == user_id)
    )
    if not job_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Job not found")

    # Aggregate stats
    total_result = await db.execute(
        select(func.count()).where(Resume.job_id == job_id)
    )
    total = total_result.scalar() or 0

    # Candidate aggregates
    agg = await db.execute(
        select(
            func.count(Candidate.id).label("total_candidates"),
            func.avg(Candidate.ai_score).label("avg_score"),
            func.sum(
                func.cast(Candidate.status == CandidateStatus.SHORTLISTED, type_=func.Integer())
            ).label("shortlisted"),
            func.sum(
                func.cast(Candidate.status == CandidateStatus.REJECTED, type_=func.Integer())
            ).label("rejected"),
        ).where(Candidate.job_id == job_id)
    )
    agg_row = agg.first()

    return DashboardStats(
        total_resumes=total,
        processed=agg_row.total_candidates if agg_row else 0,
        shortlisted=int(agg_row.shortlisted or 0) if agg_row else 0,
        rejected=int(agg_row.rejected or 0) if agg_row else 0,
        pending=total - (agg_row.total_candidates or 0) if agg_row else total,
        avg_score=round(float(agg_row.avg_score or 0), 1) if agg_row else 0.0,
        top_skills=[],
        education_distribution=[],
        experience_distribution=[],
        location_distribution=[],
        score_distribution=[],
    )


@router.get(
    "/job/{job_id}/export",
    summary="Export candidates as CSV",
)
async def export_candidates(
    job_id: str,
    status_filter: Optional[str] = Query(None, alias="status"),
    min_score: Optional[float] = Query(None, ge=0),
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Export filtered candidates to CSV."""
    from fastapi.responses import StreamingResponse
    import csv
    import io

    query = select(Candidate).where(Candidate.job_id == job_id)
    if status_filter:
        query = query.where(Candidate.status == status_filter)
    if min_score is not None:
        query = query.where(Candidate.ai_score >= min_score)
    query = query.order_by(desc(Candidate.ai_score))

    result = await db.execute(query)
    candidates = result.scalars().all()

    # Build CSV
    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=[
        "rank", "full_name", "email", "phone", "location",
        "current_title", "current_company", "total_experience_years",
        "highest_degree", "college", "cgpa",
        "ai_score", "skills_score", "experience_score", "education_score", "ats_score",
        "skills", "status", "starred", "linkedin_url", "github_url", "ai_summary",
    ])
    writer.writeheader()
    for i, c in enumerate(candidates, 1):
        writer.writerow({
            "rank": i,
            "full_name": c.full_name,
            "email": c.email,
            "phone": c.phone,
            "location": c.location,
            "current_title": c.current_title,
            "current_company": c.current_company,
            "total_experience_years": c.total_experience_years,
            "highest_degree": c.highest_degree,
            "college": c.college,
            "cgpa": c.cgpa,
            "ai_score": c.ai_score,
            "skills_score": c.skills_score,
            "experience_score": c.experience_score,
            "education_score": c.education_score,
            "ats_score": c.ats_score,
            "skills": ", ".join(c.skills or []),
            "status": c.status,
            "starred": c.starred,
            "linkedin_url": c.linkedin_url,
            "github_url": c.github_url,
            "ai_summary": c.ai_summary,
        })

    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=candidates_{job_id}.csv"},
    )
