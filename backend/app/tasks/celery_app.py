"""
Celery task queue for background resume processing.
"""
from celery import Celery
from app.core.config import settings
import logging

logger = logging.getLogger(__name__)

celery_app = Celery(
    "resumeiq",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
    include=["app.tasks.resume_tasks"],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
    task_routes={
        "app.tasks.resume_tasks.process_resume": {"queue": "resume_processing"},
        "app.tasks.resume_tasks.process_resume_batch": {"queue": "resume_processing"},
        "app.tasks.resume_tasks.sync_drive_folder": {"queue": "drive_sync"},
        "app.tasks.resume_tasks.run_ai_ranking": {"queue": "ai_ranking"},
    },
    task_queue_max_priority=10,
    worker_max_tasks_per_child=100,
    result_expires=3600,
)
