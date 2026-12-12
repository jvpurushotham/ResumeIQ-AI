"""
Resume upload and management endpoints with WebSocket progress streaming.
"""
import os
import io
import zipfile
import hashlib
import logging
import asyncio
from typing import Optional
from datetime import datetime, timezone

from fastapi import (
    APIRouter, Depends, HTTPException, UploadFile, File, Form,
    WebSocket, WebSocketDisconnect, status, BackgroundTasks, Query
)
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
import redis.asyncio as aioredis

from app.core.database import get_db
from app.core.config import settings
from app.core.security import get_current_user_id
from app.models.models import Resume, Job, SourceType, ResumeStatus
from app.schemas.schemas import (
    ResumeUploadResponse, BulkUploadResponse, ResumeStatus_Schema
)
from app.services.storage.storage import get_storage
from app.tasks.resume_tasks import process_resume

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/resumes", tags=["Resumes"])

# Allowed file types
ALLOWED_EXTENSIONS = {".pdf", ".docx", ".doc"}
ALLOWED_MIME_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/msword",
}
MAX_FILE_SIZE = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024  # bytes


def validate_file(filename: str, size: int) -> None:
    ext = os.path.splitext(filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"File type '{ext}' not supported. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
        )
    if size > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail=f"File too large ({size // 1024}KB). Max: {settings.MAX_UPLOAD_SIZE_MB}MB"
        )


@router.post(
    "/upload",
    response_model=ResumeUploadResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload a single resume",
)
async def upload_resume(
    file: UploadFile = File(...),
    job_id: str = Form(...),
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Upload a single PDF or DOCX resume for processing."""
    file_bytes = await file.read()
    validate_file(file.filename, len(file_bytes))

    # Verify job exists and belongs to user
    job_result = await db.execute(
        select(Job).where(Job.id == job_id, Job.owner_id == user_id)
    )
    job = job_result.scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    # Check for duplicate
    file_hash = hashlib.sha256(file_bytes).hexdigest()
    existing = await db.execute(
        select(Resume).where(Resume.job_id == job_id, Resume.file_hash == file_hash)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=409,
            detail="This resume has already been uploaded for this job"
        )

    # Save to storage
    storage = get_storage()
    file_path, _ = await storage.save(file_bytes, file.filename)

    # Create DB record
    resume = Resume(
        job_id=job_id,
        owner_id=user_id,
        original_filename=file.filename,
        file_path=file_path,
        file_size=len(file_bytes),
        file_type=os.path.splitext(file.filename)[1].lower().strip("."),
        file_hash=file_hash,
        status=ResumeStatus.QUEUED,
        source=SourceType.UPLOAD,
    )
    db.add(resume)
    await db.flush()

    # Queue for processing
    process_resume.delay(
        resume_id=resume.id,
        job_id=job_id,
        file_path=file_path,
        original_filename=file.filename,
        owner_id=user_id,
    )

    return ResumeUploadResponse(
        id=resume.id,
        original_filename=resume.original_filename,
        file_size=resume.file_size,
        status=resume.status,
        created_at=resume.created_at,
    )


@router.post(
    "/upload/bulk",
    response_model=BulkUploadResponse,
    status_code=status.HTTP_202_ACCEPTED,
    summary="Upload multiple resumes or a ZIP file",
)
async def upload_bulk(
    files: list[UploadFile] = File(...),
    job_id: str = Form(...),
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """
    Upload multiple resumes at once or a ZIP archive.
    ZIP archives are automatically extracted.
    """
    # Verify job
    job_result = await db.execute(
        select(Job).where(Job.id == job_id, Job.owner_id == user_id)
    )
    if not job_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Job not found")

    all_files: list[tuple[str, bytes]] = []

    for upload_file in files:
        file_bytes = await upload_file.read()
        ext = os.path.splitext(upload_file.filename)[1].lower()

        if ext == ".zip":
            # Extract ZIP
            try:
                with zipfile.ZipFile(io.BytesIO(file_bytes)) as zf:
                    for name in zf.namelist():
                        if os.path.splitext(name)[1].lower() in ALLOWED_EXTENSIONS:
                            all_files.append((os.path.basename(name), zf.read(name)))
            except zipfile.BadZipFile:
                raise HTTPException(status_code=400, detail=f"Invalid ZIP file: {upload_file.filename}")
        elif ext in ALLOWED_EXTENSIONS:
            all_files.append((upload_file.filename, file_bytes))

    queued_ids = []
    duplicates = 0
    errors = 0

    for filename, file_bytes in all_files[:500]:  # Safety limit: 500 resumes
        if len(file_bytes) > MAX_FILE_SIZE:
            errors += 1
            continue

        file_hash = hashlib.sha256(file_bytes).hexdigest()

        # Check duplicate
        existing = await db.execute(
            select(Resume).where(Resume.job_id == job_id, Resume.file_hash == file_hash)
        )
        if existing.scalar_one_or_none():
            duplicates += 1
            continue

        try:
            storage = get_storage()
            file_path, _ = await storage.save(file_bytes, filename)

            resume = Resume(
                job_id=job_id,
                owner_id=user_id,
                original_filename=filename,
                file_path=file_path,
                file_size=len(file_bytes),
                file_type=os.path.splitext(filename)[1].lower().strip("."),
                file_hash=file_hash,
                status=ResumeStatus.QUEUED,
                source=SourceType.UPLOAD,
            )
            db.add(resume)
            await db.flush()
            queued_ids.append(resume.id)

            # Queue for processing
            process_resume.delay(
                resume_id=resume.id,
                job_id=job_id,
                file_path=file_path,
                original_filename=filename,
                owner_id=user_id,
            )

        except Exception as e:
            logger.error(f"Error queueing {filename}: {e}")
            errors += 1

    return BulkUploadResponse(
        total=len(all_files),
        queued=len(queued_ids),
        duplicates=duplicates,
        errors=errors,
        resume_ids=queued_ids,
    )


@router.get(
    "/{resume_id}/status",
    response_model=ResumeStatus_Schema,
    summary="Get resume processing status",
)
async def get_resume_status(
    resume_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Poll the processing status of a specific resume."""
    result = await db.execute(
        select(Resume).where(Resume.id == resume_id, Resume.owner_id == user_id)
    )
    resume = result.scalar_one_or_none()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    return ResumeStatus_Schema.model_validate(resume)


@router.get(
    "/job/{job_id}",
    summary="List all resumes for a job",
)
async def list_resumes_for_job(
    job_id: str,
    status_filter: Optional[str] = Query(None, alias="status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """List all resumes uploaded for a specific job with pagination."""
    query = select(Resume).where(Resume.job_id == job_id, Resume.owner_id == user_id)
    if status_filter:
        query = query.where(Resume.status == status_filter)

    total_result = await db.execute(
        select(func.count()).select_from(Resume).where(
            Resume.job_id == job_id, Resume.owner_id == user_id
        )
    )
    total = total_result.scalar()

    query = query.offset((page - 1) * page_size).limit(page_size).order_by(Resume.created_at.desc())
    result = await db.execute(query)
    resumes = result.scalars().all()

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "has_next": (page * page_size) < total,
        "resumes": [ResumeStatus_Schema.model_validate(r) for r in resumes],
    }


@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_resume(
    resume_id: str,
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Delete a resume and its candidate record."""
    result = await db.execute(
        select(Resume).where(Resume.id == resume_id, Resume.owner_id == user_id)
    )
    resume = result.scalar_one_or_none()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    # Delete from storage
    try:
        storage = get_storage()
        await storage.delete(resume.file_path)
    except Exception as e:
        logger.warning(f"Could not delete file from storage: {e}")

    await db.delete(resume)


# ── WebSocket for real-time progress ─────────────────────────────────────────
class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[str, list[WebSocket]] = {}

    async def connect(self, job_id: str, ws: WebSocket) -> None:
        await ws.accept()
        if job_id not in self.active_connections:
            self.active_connections[job_id] = []
        self.active_connections[job_id].append(ws)

    def disconnect(self, job_id: str, ws: WebSocket) -> None:
        if job_id in self.active_connections:
            self.active_connections[job_id].discard(ws)

    async def broadcast(self, job_id: str, message: dict) -> None:
        if job_id in self.active_connections:
            dead = []
            for ws in self.active_connections[job_id]:
                try:
                    await ws.send_json(message)
                except Exception:
                    dead.append(ws)
            for d in dead:
                self.active_connections[job_id].discard(d)


manager = ConnectionManager()


@router.websocket("/ws/{job_id}")
async def websocket_progress(ws: WebSocket, job_id: str):
    """
    WebSocket endpoint for real-time resume processing progress.
    Subscribe to job:{job_id}:progress Redis channel.
    """
    await manager.connect(job_id, ws)
    r = None
    pubsub = None
    try:
        r = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
        pubsub = r.pubsub()
        await pubsub.subscribe(f"job:{job_id}:progress")

        import json
        while True:
            message = await pubsub.get_message(ignore_subscribe_messages=True, timeout=1.0)
            if message and message["type"] == "message":
                data = json.loads(message["data"])
                await ws.send_json(data)
            await asyncio.sleep(0.05)

    except WebSocketDisconnect:
        logger.info(f"WS client disconnected from job {job_id}")
    except Exception as e:
        logger.error(f"WS error: {e}")
    finally:
        manager.disconnect(job_id, ws)
        if pubsub:
            await pubsub.unsubscribe(f"job:{job_id}:progress")
        if r:
            await r.close()
