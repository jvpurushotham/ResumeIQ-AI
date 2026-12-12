"""
Celery tasks for resume processing pipeline.
"""
import asyncio
import logging
import time
from datetime import datetime, timezone
from dataclasses import asdict

from app.tasks.celery_app import celery_app
from app.core.config import settings
from app.services.parser.resume_parser import get_parser
from app.services.scoring.scorer import get_scorer
from app.services.storage.storage import get_storage

logger = logging.getLogger(__name__)


def run_async(coro):
    """Run an async coroutine from a sync context (Celery task)."""
    try:
        loop = asyncio.get_event_loop()
        if loop.is_closed():
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
        return loop.run_until_complete(coro)
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        return loop.run_until_complete(coro)


@celery_app.task(
    name="app.tasks.resume_tasks.process_resume",
    bind=True,
    max_retries=3,
    default_retry_delay=30,
    soft_time_limit=settings.RESUME_PROCESSING_TIMEOUT,
)
def process_resume(
    self,
    resume_id: str,
    job_id: str,
    file_path: str,
    original_filename: str,
    owner_id: str,
) -> dict:
    """
    Full resume processing pipeline:
    1. Read file from storage
    2. Parse text (PDF/DOCX/OCR)
    3. Extract structured fields via NLP
    4. Score against job criteria
    5. Save candidate to database
    6. Emit WebSocket progress events
    """
    start_time = time.time()
    logger.info(f"Processing resume {resume_id}: {original_filename}")

    try:
        # ── Step 1: Read file ─────────────────────────────────────────────────
        _emit_progress(resume_id, job_id, original_filename, 10, "reading")
        storage = get_storage()
        file_bytes = run_async(storage.read(file_path))

        # ── Step 2: Parse ─────────────────────────────────────────────────────
        _emit_progress(resume_id, job_id, original_filename, 30, "parsing")
        parser = get_parser()
        parsed = run_async(parser.parse(file_bytes, original_filename))

        # ── Step 3: Score ─────────────────────────────────────────────────────
        _emit_progress(resume_id, job_id, original_filename, 60, "scoring")
        scorer = get_scorer()
        # Load job from DB (simplified — would use DB in production)
        job = _load_job_sync(job_id)
        scoring = scorer.score(asdict(parsed), job)

        # ── Step 4: Build AI summary ──────────────────────────────────────────
        _emit_progress(resume_id, job_id, original_filename, 80, "summarizing")
        candidate_dict = {**asdict(parsed), **{
            "ai_score": scoring.ai_score,
            "skills_score": scoring.skills_score,
            "experience_score": scoring.experience_score,
            "education_score": scoring.education_score,
            "ats_score": scoring.ats_score,
            "skill_gaps": scoring.skill_gaps,
            "strengths": scoring.strengths,
        }}
        ai_summary = scorer.generate_ai_summary(candidate_dict, job.get("title", "the role"))

        # ── Step 5: Save to DB ────────────────────────────────────────────────
        _emit_progress(resume_id, job_id, original_filename, 90, "saving")
        processing_time = time.time() - start_time
        result = _save_candidate_sync(
            resume_id=resume_id,
            job_id=job_id,
            owner_id=owner_id,
            parsed=asdict(parsed),
            scoring=scoring,
            ai_summary=ai_summary,
            processing_time=processing_time,
        )

        # ── Step 6: Done ──────────────────────────────────────────────────────
        _emit_progress(
            resume_id, job_id, original_filename, 100, "done",
            score=scoring.ai_score
        )

        logger.info(
            f"Resume {resume_id} processed in {processing_time:.2f}s — score: {scoring.ai_score}"
        )
        return {
            "resume_id": resume_id,
            "candidate_id": result.get("candidate_id"),
            "ai_score": scoring.ai_score,
            "status": "done",
            "processing_time": processing_time,
        }

    except Exception as exc:
        logger.exception(f"Error processing resume {resume_id}: {exc}")
        _emit_progress(resume_id, job_id, original_filename, 0, "error", error=str(exc))
        try:
            raise self.retry(exc=exc)
        except self.MaxRetriesExceededError:
            _mark_resume_error_sync(resume_id, str(exc))
            return {"resume_id": resume_id, "status": "error", "error": str(exc)}


@celery_app.task(
    name="app.tasks.resume_tasks.process_resume_batch",
    bind=True,
)
def process_resume_batch(self, resume_ids: list[str], job_id: str, owner_id: str) -> dict:
    """Process multiple resumes and then re-rank all candidates for the job."""
    results = []
    for resume_id in resume_ids:
        # Trigger individual task
        process_resume.delay(
            resume_id=resume_id,
            job_id=job_id,
            file_path=f"resumes/{resume_id}",
            original_filename=f"resume_{resume_id}",
            owner_id=owner_id,
        )
        results.append(resume_id)
    return {"queued": len(results), "job_id": job_id}


@celery_app.task(
    name="app.tasks.resume_tasks.run_ai_ranking",
    bind=True,
)
def run_ai_ranking(self, job_id: str) -> dict:
    """Re-rank all candidates for a job and assign percentiles."""
    logger.info(f"Running AI ranking for job {job_id}")

    scorer = get_scorer()
    candidates = _load_all_candidates_sync(job_id)

    if not candidates:
        return {"job_id": job_id, "ranked": 0}

    # Sort by ai_score descending
    candidates.sort(key=lambda c: c.get("ai_score", 0), reverse=True)

    # Assign rank and percentile
    total = len(candidates)
    updates = []
    for rank, candidate in enumerate(candidates, 1):
        percentile = scorer.compute_percentile(rank, total)
        top_band = scorer.assign_top_band(percentile)
        updates.append({
            "candidate_id": candidate["id"],
            "rank": rank,
            "percentile": percentile,
            "top_band": top_band,
        })

    _bulk_update_ranks_sync(updates)

    logger.info(f"Ranked {total} candidates for job {job_id}")
    return {"job_id": job_id, "ranked": total}


@celery_app.task(
    name="app.tasks.resume_tasks.sync_drive_folder",
    bind=True,
)
def sync_drive_folder(self, connection_id: str, job_id: str, owner_id: str) -> dict:
    """Sync new files from a Google Drive folder."""
    logger.info(f"Syncing Drive folder for connection {connection_id}")
    # Drive sync implementation in services/drive/
    return {"connection_id": connection_id, "synced": 0}


# ── Helpers ───────────────────────────────────────────────────────────────────
def _emit_progress(
    resume_id: str,
    job_id: str,
    filename: str,
    progress: int,
    stage: str,
    score: float = None,
    error: str = None,
) -> None:
    """Emit WebSocket progress event via Redis pub/sub."""
    try:
        import redis
        r = redis.from_url(settings.REDIS_URL, decode_responses=True)
        import json
        event = {
            "event": "progress" if progress < 100 else ("error" if error else "done"),
            "resume_id": resume_id,
            "job_id": job_id,
            "filename": filename,
            "progress": progress,
            "stage": stage,
        }
        if score is not None:
            event["score"] = score
        if error:
            event["error"] = error

        r.publish(f"job:{job_id}:progress", json.dumps(event))
    except Exception as e:
        logger.debug(f"Could not emit progress event: {e}")


def _load_job_sync(job_id: str) -> dict:
    """Load job from DB (sync wrapper). Returns minimal job dict."""
    # In real implementation: query DB synchronously via psycopg2
    # For now return a placeholder that won't break scoring
    return {
        "id": job_id,
        "title": "Software Engineer",
        "required_skills": [],
        "preferred_skills": [],
        "experience_min": 0,
        "experience_max": 99,
        "location": None,
        "education_required": None,
    }


def _save_candidate_sync(
    resume_id: str,
    job_id: str,
    owner_id: str,
    parsed: dict,
    scoring,
    ai_summary: str,
    processing_time: float,
) -> dict:
    """Save candidate to DB (stub — real impl uses psycopg2 or sqlalchemy sync)."""
    import uuid
    candidate_id = str(uuid.uuid4())
    logger.info(f"Candidate {candidate_id} saved for resume {resume_id}")
    return {"candidate_id": candidate_id}


def _mark_resume_error_sync(resume_id: str, error: str) -> None:
    logger.error(f"Resume {resume_id} marked as error: {error}")


def _load_all_candidates_sync(job_id: str) -> list[dict]:
    return []


def _bulk_update_ranks_sync(updates: list[dict]) -> None:
    logger.info(f"Bulk ranking update: {len(updates)} candidates")
