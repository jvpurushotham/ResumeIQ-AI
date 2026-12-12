"""
AI-powered advanced features endpoint:
- Candidate evaluation with GPT-4o
- Interview kit generation
- Candidate comparison
- Semantic search
- Skill gap analysis
"""
import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from dataclasses import asdict

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.models import Candidate, Job, Resume
from app.services.ai.evaluator import get_ai_service
from app.services.ai.vector_search import get_vector_search

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/ai", tags=["AI Features"])


# ── Candidate Evaluation ──────────────────────────────────────────────────────
@router.post(
    "/evaluate/{candidate_id}",
    summary="Run GPT-4o evaluation on a candidate",
)
async def evaluate_candidate(
    candidate_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    Generate a comprehensive AI evaluation including:
    - Overall score and grade (A+, A, B+, B, C, D)
    - Strengths and weaknesses
    - Skill gap analysis
    - Hire recommendation (STRONG_HIRE, HIRE, MAYBE, NO_HIRE)
    - Detailed breakdown by dimension
    """
    # Load candidate and job
    cand_result = await db.execute(
        select(Candidate)
        .join(Job, Candidate.job_id == Job.id)
        .where(Candidate.id == candidate_id, Job.owner_id == user_id)
    )
    candidate = cand_result.scalar_one_or_none()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    job_result = await db.execute(select(Job).where(Job.id == candidate.job_id))
    job = job_result.scalar_one_or_none()

    # Convert to dict
    candidate_dict = {
        "id": candidate.id,
        "full_name": candidate.full_name,
        "current_title": candidate.current_title,
        "current_company": candidate.current_company,
        "total_experience_years": candidate.total_experience_years,
        "highest_degree": candidate.highest_degree,
        "college": candidate.college,
        "skills": candidate.skills or [],
        "certifications": candidate.certifications or [],
        "location": candidate.location,
        "cgpa": candidate.cgpa,
        "ai_score": candidate.ai_score,
        "skill_gaps": candidate.skill_gaps or [],
    }

    job_dict = {
        "id": job.id,
        "title": job.title,
        "required_skills": job.required_skills or [],
        "preferred_skills": job.preferred_skills or [],
        "experience_min": job.experience_min or 0,
        "location": job.location,
        "education_required": job.education_required,
    }

    ai_service = get_ai_service()
    evaluation = await ai_service.evaluate_candidate(
        candidate_dict, job_dict, job.screening_weights
    )

    # Update candidate with new evaluation data
    candidate.ai_score = evaluation.ai_score
    candidate.skill_gaps = evaluation.skill_gaps
    candidate.strengths = evaluation.strengths
    candidate.ai_summary = evaluation.summary
    await db.commit()

    return {
        "candidate_id": candidate_id,
        "ai_score": evaluation.ai_score,
        "grade": evaluation.grade,
        "recommendation": evaluation.recommendation,
        "strengths": evaluation.strengths,
        "weaknesses": evaluation.weaknesses,
        "skill_gaps": evaluation.skill_gaps,
        "summary": evaluation.summary,
        "breakdown": evaluation.detailed_breakdown,
    }


# ── Interview Kit ─────────────────────────────────────────────────────────────
@router.post(
    "/interview-kit/{candidate_id}",
    summary="Generate tailored interview questions",
)
async def generate_interview_kit(
    candidate_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    Generate a complete interview kit tailored to this specific candidate:
    - Technical questions (skills-specific)
    - Behavioral questions (STAR method)
    - Situational questions
    - Skill assessment tasks
    - Red flags to probe
    - Evaluation criteria
    """
    cand_result = await db.execute(
        select(Candidate)
        .join(Job, Candidate.job_id == Job.id)
        .where(Candidate.id == candidate_id, Job.owner_id == user_id)
    )
    candidate = cand_result.scalar_one_or_none()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    job_result = await db.execute(select(Job).where(Job.id == candidate.job_id))
    job = job_result.scalar_one_or_none()

    candidate_dict = {
        "full_name": candidate.full_name,
        "skills": candidate.skills or [],
        "total_experience_years": candidate.total_experience_years,
        "current_title": candidate.current_title,
        "skill_gaps": candidate.skill_gaps or [],
        "experience_entries": candidate.experience_entries or [],
    }

    job_dict = {
        "title": job.title,
        "required_skills": job.required_skills or [],
    }

    ai_service = get_ai_service()
    kit = await ai_service.generate_interview_kit(candidate_dict, job_dict)

    return {
        "candidate_id": candidate_id,
        "candidate_name": candidate.full_name,
        "job_title": job.title,
        "technical_questions": kit.technical_questions,
        "behavioral_questions": kit.behavioral_questions,
        "situational_questions": kit.situational_questions,
        "skill_assessment_tasks": kit.skill_assessment_tasks,
        "red_flags": kit.red_flags,
        "evaluation_criteria": kit.evaluation_criteria,
    }


# ── Candidate Comparison ──────────────────────────────────────────────────────
@router.post(
    "/compare",
    summary="Side-by-side AI comparison of candidates",
)
async def compare_candidates(
    candidate_ids: list[str],
    job_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    Compare 2-5 candidates side-by-side with AI analysis:
    - Ranked ordering with explanations
    - Dimension-by-dimension comparison table
    - Overall hiring recommendation
    """
    if len(candidate_ids) < 2 or len(candidate_ids) > 5:
        raise HTTPException(
            status_code=400,
            detail="Provide 2-5 candidate IDs for comparison"
        )

    # Verify job ownership
    job_result = await db.execute(
        select(Job).where(Job.id == job_id, Job.owner_id == user_id)
    )
    job = job_result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    # Load candidates
    cand_result = await db.execute(
        select(Candidate).where(
            Candidate.id.in_(candidate_ids),
            Candidate.job_id == job_id,
        )
    )
    candidates = cand_result.scalars().all()

    if len(candidates) < 2:
        raise HTTPException(status_code=404, detail="Could not find enough candidates")

    candidate_dicts = [
        {
            "id": c.id,
            "full_name": c.full_name or f"Candidate {i+1}",
            "ai_score": c.ai_score or 0,
            "skills": c.skills or [],
            "total_experience_years": c.total_experience_years or 0,
            "highest_degree": c.highest_degree,
            "certifications": c.certifications or [],
            "location": c.location,
            "current_title": c.current_title,
        }
        for i, c in enumerate(candidates)
    ]

    job_dict = {"title": job.title, "required_skills": job.required_skills or []}

    ai_service = get_ai_service()
    result = await ai_service.compare_candidates(candidate_dicts, job_dict)

    return {
        "job_id": job_id,
        "winner_id": result.winner_id,
        "winner_reason": result.winner_reason,
        "rankings": result.rankings,
        "comparison_table": result.comparison_table,
        "ai_recommendation": result.ai_recommendation,
    }


# ── Semantic Search ───────────────────────────────────────────────────────────
@router.get(
    "/search/{job_id}",
    summary="Semantic search through candidates",
)
async def semantic_search(
    job_id: str,
    q: str = Query(..., min_length=3, description="Natural language search query"),
    top_k: int = Query(10, ge=1, le=50),
    min_similarity: float = Query(0.3, ge=0.0, le=1.0),
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    Semantic search using FAISS vector similarity.
    Query examples:
    - "Python developer with cloud experience"
    - "Machine learning engineer with NLP background"
    - "Full stack developer who has led teams"
    """
    # Verify job
    job_result = await db.execute(
        select(Job).where(Job.id == job_id, Job.owner_id == user_id)
    )
    if not job_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Job not found")

    # Generate query embedding
    ai_service = get_ai_service()
    query_embedding = await ai_service.generate_embedding(q)

    if not query_embedding:
        # Fallback: keyword search in DB
        return await _keyword_search(db, job_id, q, top_k)

    # FAISS search
    vector_search = get_vector_search()
    results = vector_search.search(
        job_id=job_id,
        query_embedding=query_embedding,
        top_k=top_k,
        min_similarity=min_similarity,
    )

    if not results:
        return await _keyword_search(db, job_id, q, top_k)

    # Load candidate details
    candidate_ids = [r.candidate_id for r in results]
    cand_result = await db.execute(
        select(Candidate).where(Candidate.id.in_(candidate_ids))
    )
    candidates_by_id = {c.id: c for c in cand_result.scalars().all()}

    return {
        "query": q,
        "total": len(results),
        "search_type": "semantic",
        "results": [
            {
                "candidate_id": r.candidate_id,
                "similarity_score": r.similarity_score,
                "candidate": {
                    "full_name": candidates_by_id.get(r.candidate_id, {}).full_name if r.candidate_id in candidates_by_id else None,
                    "current_title": candidates_by_id[r.candidate_id].current_title if r.candidate_id in candidates_by_id else None,
                    "ai_score": candidates_by_id[r.candidate_id].ai_score if r.candidate_id in candidates_by_id else None,
                    "skills": (candidates_by_id[r.candidate_id].skills or [])[:8] if r.candidate_id in candidates_by_id else [],
                } if r.candidate_id in candidates_by_id else None,
            }
            for r in results
        ],
    }


async def _keyword_search(db: AsyncSession, job_id: str, query: str, top_k: int):
    """Fallback keyword search when FAISS/embeddings unavailable."""
    from sqlalchemy import or_
    terms = query.lower().split()[:5]

    result = await db.execute(
        select(Candidate)
        .where(
            Candidate.job_id == job_id,
            or_(
                *[Candidate.full_name.ilike(f"%{t}%") for t in terms],
                *[Candidate.current_title.ilike(f"%{t}%") for t in terms],
            )
        )
        .limit(top_k)
    )
    candidates = result.scalars().all()

    return {
        "query": query,
        "total": len(candidates),
        "search_type": "keyword_fallback",
        "results": [
            {
                "candidate_id": c.id,
                "similarity_score": 0.8,
                "candidate": {
                    "full_name": c.full_name,
                    "current_title": c.current_title,
                    "ai_score": c.ai_score,
                    "skills": (c.skills or [])[:8],
                },
            }
            for c in candidates
        ],
    }


# ── Index Management ──────────────────────────────────────────────────────────
@router.post(
    "/index/{job_id}",
    summary="Build/rebuild FAISS index for a job",
)
async def build_index(
    job_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    Build the semantic search index for all processed candidates in a job.
    Typically auto-triggered after batch processing completes.
    """
    # Verify job
    job_result = await db.execute(
        select(Job).where(Job.id == job_id, Job.owner_id == user_id)
    )
    if not job_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Job not found")

    # Load candidates with embeddings
    cand_result = await db.execute(
        select(Candidate).where(
            Candidate.job_id == job_id,
            Candidate.embedding.is_not(None),
        )
    )
    candidates = cand_result.scalars().all()

    if not candidates:
        return {"indexed": 0, "message": "No candidates with embeddings found"}

    vector_search = get_vector_search()
    pairs = [(c.id, c.embedding) for c in candidates if c.embedding]
    indexed = vector_search.rebuild_index(job_id, pairs)
    vector_search.save_index(job_id)

    return {
        "job_id": job_id,
        "indexed": indexed,
        "total_candidates": len(candidates),
        "message": f"Successfully indexed {indexed} candidates",
    }


@router.get(
    "/index/{job_id}/stats",
    summary="Get FAISS index stats for a job",
)
async def get_index_stats(
    job_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    vector_search = get_vector_search()
    return vector_search.get_index_stats(job_id)


# ── Skill Gap Analysis ────────────────────────────────────────────────────────
@router.get(
    "/skill-gaps/{job_id}",
    summary="Aggregate skill gap analysis across all candidates",
)
async def skill_gap_analysis(
    job_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    Aggregate skill gaps across all candidates for a job.
    Useful for identifying market-wide skill shortages.
    """
    job_result = await db.execute(
        select(Job).where(Job.id == job_id, Job.owner_id == user_id)
    )
    job = job_result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    cand_result = await db.execute(
        select(Candidate).where(Candidate.job_id == job_id)
    )
    candidates = cand_result.scalars().all()

    if not candidates:
        return {"job_id": job_id, "total_candidates": 0, "skill_gaps": []}

    # Aggregate gaps
    gap_counts: dict[str, int] = {}
    all_skills: dict[str, int] = {}

    for c in candidates:
        for gap in (c.skill_gaps or []):
            gap_counts[gap] = gap_counts.get(gap, 0) + 1
        for skill in (c.skills or []):
            all_skills[skill] = all_skills.get(skill, 0) + 1

    required = job.required_skills or []
    gap_analysis = [
        {
            "skill": skill,
            "candidates_missing": count,
            "pct_missing": round(count / len(candidates) * 100, 1),
            "is_required": skill in required,
            "severity": "critical" if count / len(candidates) > 0.7 else "moderate" if count / len(candidates) > 0.4 else "low",
        }
        for skill, count in sorted(gap_counts.items(), key=lambda x: -x[1])[:20]
    ]

    top_skills = [
        {"skill": skill, "count": count, "pct": round(count / len(candidates) * 100, 1)}
        for skill, count in sorted(all_skills.items(), key=lambda x: -x[1])[:20]
    ]

    return {
        "job_id": job_id,
        "total_candidates": len(candidates),
        "required_skills": required,
        "skill_gaps": gap_analysis,
        "most_common_skills": top_skills,
        "coverage": {
            skill: {
                "have_it": sum(1 for c in candidates if skill in (c.skills or [])),
                "pct": round(sum(1 for c in candidates if skill in (c.skills or [])) / len(candidates) * 100, 1),
            }
            for skill in required
        },
    }
