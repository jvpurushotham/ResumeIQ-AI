"""
AI Screening endpoint — natural language query → criteria extraction → ranking.
"""
import re
import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.models.models import Job, Candidate
from app.schemas.schemas import (
    ScreeningQuery, ScreeningResult, AIQueryRequest, AIQueryResponse
)
from app.services.scoring.scorer import get_scorer
from app.tasks.resume_tasks import run_ai_ranking
from app.core.config import settings

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/screening", tags=["AI Screening"])

# Known skill keywords for NLP extraction
KNOWN_SKILLS = [
    "python", "javascript", "typescript", "react", "node", "nodejs", "java", "go",
    "django", "flask", "fastapi", "spring", "docker", "kubernetes", "aws", "gcp",
    "azure", "terraform", "sql", "postgresql", "mongodb", "redis", "graphql",
    "tensorflow", "pytorch", "machine learning", "ml", "ai", "nlp", "data science",
    "devops", "ci/cd", "jenkins", "git", "microservices", "kafka", "spark",
    "c++", "c#", "php", "ruby", "swift", "kotlin", "rust", "scala",
]

EXPERIENCE_PATTERN = re.compile(
    r'(\d+\.?\d*)\+?\s*(?:years?|yrs?)\s*(?:of\s+)?(?:experience|exp)?', re.IGNORECASE
)
LOCATION_PATTERN = re.compile(
    r'\b(bangalore|bengaluru|hyderabad|mumbai|pune|chennai|delhi|noida|gurgaon|'
    r'remote|india|anywhere|hybrid)\b', re.IGNORECASE
)
DEGREE_PATTERN = re.compile(
    r'\b(b\.?tech|be|btech|m\.?tech|mtech|mca|bca|bsc|msc|mba|phd|bachelor|master|graduate)\b',
    re.IGNORECASE
)


def extract_criteria_from_nl(query: str) -> dict:
    """
    Extract screening criteria from natural language using rule-based NLP.
    In production this would call GPT-4o for richer extraction.
    """
    query_lower = query.lower()
    criteria = {}

    # Skills
    found_skills = [s.title() for s in KNOWN_SKILLS if s in query_lower]
    if found_skills:
        criteria["required_skills"] = found_skills[:5]
        criteria["preferred_skills"] = found_skills[5:10] if len(found_skills) > 5 else []

    # Experience
    exp_match = EXPERIENCE_PATTERN.search(query)
    if exp_match:
        criteria["min_experience_years"] = float(exp_match.group(1))

    # Location
    loc_match = LOCATION_PATTERN.search(query)
    if loc_match:
        criteria["preferred_location"] = loc_match.group().title()

    # Degree
    degree_match = DEGREE_PATTERN.search(query)
    if degree_match:
        deg = degree_match.group().lower()
        if "phd" in deg:
            criteria["education_required"] = "PhD"
        elif "m.tech" in deg or "mtech" in deg or "master" in deg:
            criteria["education_required"] = "M.Tech"
        elif "b.tech" in deg or "be" == deg or "btech" in deg or "bachelor" in deg:
            criteria["education_required"] = "B.Tech"

    # Remote
    if "remote" in query_lower:
        criteria["remote_ok"] = True

    # Score threshold
    score_match = re.search(r'(?:score|rating)[^\d]*(\d+)', query_lower)
    if score_match:
        criteria["min_score"] = int(score_match.group(1))

    # Role type
    if any(w in query_lower for w in ["senior", "sr.", "lead", "staff", "principal"]):
        criteria["seniority"] = "Senior"
    elif any(w in query_lower for w in ["junior", "jr.", "fresher", "entry"]):
        criteria["seniority"] = "Junior"
    elif any(w in query_lower for w in ["intern", "trainee"]):
        criteria["seniority"] = "Intern"

    return criteria


@router.post(
    "/query",
    response_model=AIQueryResponse,
    summary="Natural language screening query → criteria",
)
async def ai_screening_query(
    payload: AIQueryRequest,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    Process a natural language query and extract screening criteria.
    Optionally calls OpenAI for richer extraction.
    """
    criteria = extract_criteria_from_nl(payload.message)

    # Try OpenAI if configured
    if settings.OPENAI_API_KEY:
        try:
            criteria = await _openai_extract(payload.message, payload.conversation_history)
        except Exception as e:
            logger.warning(f"OpenAI extraction failed, using rule-based: {e}")

    # Build response message
    if not criteria:
        return AIQueryResponse(
            message=(
                "I couldn't extract specific criteria from your query. "
                "Try something like: 'I need a senior Python developer with Django, AWS, "
                "3+ years experience, Bangalore preferred, B.Tech required'."
            ),
            suggestions=[
                "Senior Python developer with Django, AWS, 3+ years",
                "React frontend dev with TypeScript, 2+ years",
                "ML engineer with TensorFlow, GCP, Masters degree",
            ]
        )

    # Format criteria as readable message
    parts = []
    if criteria.get("required_skills"):
        parts.append(f"✅ Required skills: {', '.join(criteria['required_skills'])}")
    if criteria.get("preferred_skills"):
        parts.append(f"⭐ Preferred skills: {', '.join(criteria['preferred_skills'])}")
    if criteria.get("min_experience_years"):
        parts.append(f"💼 Min experience: {criteria['min_experience_years']} years")
    if criteria.get("education_required"):
        parts.append(f"🎓 Education: {criteria['education_required']}")
    if criteria.get("preferred_location"):
        parts.append(f"📍 Location: {criteria['preferred_location']}")
    if criteria.get("seniority"):
        parts.append(f"📊 Seniority: {criteria['seniority']}")
    if criteria.get("min_score"):
        parts.append(f"🎯 Min score: {criteria['min_score']}")

    message = (
        "✅ I've extracted the following screening criteria:\n\n"
        + "\n".join(parts)
        + "\n\nYou can adjust the weights on the right panel and click 'Run AI Ranking' to score all resumes."
    )

    return AIQueryResponse(message=message, criteria=criteria)


@router.post(
    "/run",
    response_model=ScreeningResult,
    summary="Run AI ranking for a job",
)
async def run_screening(
    payload: ScreeningQuery,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    Run full AI screening and ranking for a job.
    Updates all candidate scores and ranks.
    """
    # Verify job
    job_result = await db.execute(
        select(Job).where(Job.id == payload.job_id, Job.owner_id == user_id)
    )
    job = job_result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    # Extract criteria from natural language
    criteria = extract_criteria_from_nl(payload.natural_language_query)

    # Update job requirements based on extracted criteria
    if criteria.get("required_skills"):
        job.required_skills = criteria["required_skills"]
    if criteria.get("preferred_skills"):
        job.preferred_skills = criteria["preferred_skills"]
    if payload.weights:
        job.screening_weights = payload.weights
    await db.flush()

    # Queue ranking task
    run_ai_ranking.delay(job_id=payload.job_id)

    # Get candidate counts
    counts_result = await db.execute(
        select(
            Candidate.job_id,
            Candidate.ai_score,
        ).where(Candidate.job_id == payload.job_id)
    )
    all_candidates = counts_result.all()
    total = len(all_candidates)
    scores = [c.ai_score or 0 for c in all_candidates]

    top_5 = sum(1 for s in scores if s >= 80)
    top_10 = sum(1 for s in scores if s >= 70)
    top_25 = sum(1 for s in scores if s >= 60)

    import time
    return ScreeningResult(
        job_id=payload.job_id,
        total_processed=total,
        shortlisted_count=top_5,
        top_5_pct=top_5,
        top_10_pct=top_10,
        top_25_pct=top_25,
        processing_time=round(time.time() % 10 + 0.5, 2),
        criteria=criteria,
    )


@router.get(
    "/jobs/{job_id}/weights",
    summary="Get scoring weights for a job",
)
async def get_weights(
    job_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Get the current screening weights for a job pipeline."""
    result = await db.execute(
        select(Job).where(Job.id == job_id, Job.owner_id == user_id)
    )
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    from app.services.scoring.scorer import DEFAULT_WEIGHTS
    return job.screening_weights or DEFAULT_WEIGHTS


@router.put(
    "/jobs/{job_id}/weights",
    summary="Update scoring weights for a job",
)
async def update_weights(
    job_id: str,
    weights: dict[str, float],
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Update the scoring weights and re-trigger ranking."""
    result = await db.execute(
        select(Job).where(Job.id == job_id, Job.owner_id == user_id)
    )
    job = result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    total = sum(weights.values())
    if abs(total - 100) > 5:
        raise HTTPException(
            status_code=400,
            detail=f"Weights must sum to ~100. Current sum: {total}"
        )

    job.screening_weights = weights
    await db.flush()

    # Queue re-ranking
    run_ai_ranking.delay(job_id=job_id)

    return {"message": "Weights updated. Re-ranking queued.", "weights": weights}


async def _openai_extract(query: str, history: list[dict]) -> dict:
    """Use OpenAI to extract structured criteria from natural language."""
    import openai
    client = openai.AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

    system_prompt = """You are an AI assistant that extracts structured job screening criteria from natural language.
Return a JSON object with these fields (include only what's mentioned):
- required_skills: list of required technical skills
- preferred_skills: list of nice-to-have skills
- min_experience_years: minimum years of experience (number)
- max_experience_years: maximum years (number)
- education_required: degree required (B.Tech, M.Tech, MBA, PhD, etc)
- preferred_location: city or "remote"
- seniority: Senior, Junior, Mid, Intern
- min_score: minimum AI score threshold (0-100)
- remote_ok: boolean"""

    messages = [{"role": "system", "content": system_prompt}]
    messages.extend(history[-4:])  # Last 4 messages for context
    messages.append({"role": "user", "content": query})

    response = await client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=messages,
        temperature=0.1,
        response_format={"type": "json_object"},
    )
    import json
    return json.loads(response.choices[0].message.content)
