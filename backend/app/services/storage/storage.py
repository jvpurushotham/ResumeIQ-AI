"""
File Storage Service
Supports Supabase Storage (primary), AWS S3, and local filesystem (dev fallback).
"""
import os
import uuid
import hashlib
import logging
import aiofiles
from pathlib import Path
from typing import Optional
from app.core.config import settings

logger = logging.getLogger(__name__)


class StorageService:
    """
    Unified file storage abstraction.
    Automatically selects: Supabase → AWS S3 → local filesystem
    """

    def __init__(self):
        self._mode = self._detect_mode()
        logger.info(f"Storage mode: {self._mode}")

        if self._mode == "supabase":
            self._init_supabase()
        elif self._mode == "s3":
            self._init_s3()
        else:
            # Local mode
            os.makedirs(settings.LOCAL_UPLOAD_DIR, exist_ok=True)

    def _detect_mode(self) -> str:
        if settings.SUPABASE_URL and settings.SUPABASE_KEY:
            return "supabase"
        elif settings.AWS_ACCESS_KEY_ID and settings.AWS_SECRET_ACCESS_KEY:
            return "s3"
        return "local"

    def _init_supabase(self):
        try:
            from supabase import create_client
            self._supabase = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
            logger.info("Supabase storage initialized")
        except ImportError:
            logger.warning("supabase-py not installed, falling back to local")
            self._mode = "local"
            os.makedirs(settings.LOCAL_UPLOAD_DIR, exist_ok=True)

    def _init_s3(self):
        try:
            import boto3
            self._s3 = boto3.client(
                "s3",
                aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                region_name=settings.AWS_REGION,
            )
            logger.info("AWS S3 storage initialized")
        except ImportError:
            logger.warning("boto3 not installed, falling back to local")
            self._mode = "local"
            os.makedirs(settings.LOCAL_UPLOAD_DIR, exist_ok=True)

    async def save(
        self,
        file_bytes: bytes,
        original_filename: str,
        folder: str = "resumes",
    ) -> tuple[str, str]:
        """
        Save file and return (file_path, file_hash).
        file_path is the storage URL or local path.
        """
        # Compute hash
        file_hash = hashlib.sha256(file_bytes).hexdigest()
        ext = Path(original_filename).suffix.lower()
        unique_name = f"{uuid.uuid4().hex}{ext}"
        storage_path = f"{folder}/{unique_name}"

        if self._mode == "supabase":
            return await self._save_supabase(file_bytes, storage_path), file_hash
        elif self._mode == "s3":
            return await self._save_s3(file_bytes, storage_path), file_hash
        else:
            return await self._save_local(file_bytes, original_filename), file_hash

    async def _save_supabase(self, file_bytes: bytes, path: str) -> str:
        import asyncio
        loop = asyncio.get_event_loop()
        response = await loop.run_in_executor(
            None,
            lambda: self._supabase.storage.from_(settings.SUPABASE_BUCKET).upload(
                path, file_bytes, {"content-type": "application/octet-stream"}
            )
        )
        # Get public URL
        url_response = self._supabase.storage.from_(settings.SUPABASE_BUCKET).get_public_url(path)
        return url_response

    async def _save_s3(self, file_bytes: bytes, path: str) -> str:
        import asyncio
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(
            None,
            lambda: self._s3.put_object(
                Bucket=settings.S3_BUCKET_NAME,
                Key=path,
                Body=file_bytes,
            )
        )
        return f"https://{settings.S3_BUCKET_NAME}.s3.{settings.AWS_REGION}.amazonaws.com/{path}"

    async def _save_local(self, file_bytes: bytes, original_filename: str) -> str:
        ext = Path(original_filename).suffix.lower()
        unique_name = f"{uuid.uuid4().hex}{ext}"
        local_path = os.path.join(settings.LOCAL_UPLOAD_DIR, unique_name)

        async with aiofiles.open(local_path, "wb") as f:
            await f.write(file_bytes)

        return local_path

    async def read(self, file_path: str) -> bytes:
        """Read file bytes from storage."""
        if self._mode == "local" or os.path.exists(file_path):
            async with aiofiles.open(file_path, "rb") as f:
                return await f.read()
        elif self._mode == "supabase":
            import asyncio
            loop = asyncio.get_event_loop()
            response = await loop.run_in_executor(
                None,
                lambda: self._supabase.storage.from_(settings.SUPABASE_BUCKET).download(file_path)
            )
            return response
        elif self._mode == "s3":
            import asyncio
            loop = asyncio.get_event_loop()
            obj = await loop.run_in_executor(
                None,
                lambda: self._s3.get_object(Bucket=settings.S3_BUCKET_NAME, Key=file_path)
            )
            return obj["Body"].read()
        else:
            raise FileNotFoundError(f"Cannot read file: {file_path}")

    async def delete(self, file_path: str) -> bool:
        """Delete a file from storage."""
        try:
            if self._mode == "local" or os.path.exists(file_path):
                if os.path.exists(file_path):
                    os.remove(file_path)
                    return True
            elif self._mode == "supabase":
                self._supabase.storage.from_(settings.SUPABASE_BUCKET).remove([file_path])
                return True
            elif self._mode == "s3":
                self._s3.delete_object(Bucket=settings.S3_BUCKET_NAME, Key=file_path)
                return True
        except Exception as e:
            logger.error(f"Delete failed for {file_path}: {e}")
        return False

    def get_public_url(self, file_path: str) -> str:
        """Get accessible URL for a stored file."""
        if self._mode == "local":
            return f"/api/v1/files/{os.path.basename(file_path)}"
        elif self._mode == "supabase":
            return self._supabase.storage.from_(settings.SUPABASE_BUCKET).get_public_url(file_path)
        elif self._mode == "s3":
            return f"https://{settings.S3_BUCKET_NAME}.s3.{settings.AWS_REGION}.amazonaws.com/{file_path}"
        return file_path


_storage_instance: Optional[StorageService] = None


def get_storage() -> StorageService:
    global _storage_instance
    if _storage_instance is None:
        _storage_instance = StorageService()
    return _storage_instance
