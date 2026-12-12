"""
FAISS Vector Search Service
Semantic candidate search using sentence embeddings + FAISS index.
"""
import logging
import json
import os
import asyncio
from typing import Optional
from dataclasses import dataclass

logger = logging.getLogger(__name__)

INDEX_SAVE_PATH = "/tmp/resumeiq_faiss"


@dataclass
class SearchResult:
    candidate_id: str
    similarity_score: float  # 0-1
    distance: float


class VectorSearchService:
    """
    FAISS-powered semantic candidate search.
    Builds and maintains per-job vector indices.
    Falls back to keyword search if FAISS not available.
    """

    def __init__(self):
        self._faiss_available = self._check_faiss()
        self._indices: dict[str, Any] = {}   # job_id → faiss.Index
        self._id_maps: dict[str, list[str]] = {}  # job_id → [candidate_id, ...]
        self._embedding_dim = 1536  # text-embedding-3-small

        if self._faiss_available:
            os.makedirs(INDEX_SAVE_PATH, exist_ok=True)
            logger.info("FAISS vector search initialized")
        else:
            logger.warning("FAISS not available — using keyword fallback")

    def _check_faiss(self) -> bool:
        try:
            import faiss
            return True
        except ImportError:
            return False

    # ── Index Management ──────────────────────────────────────────────────────
    def _get_or_create_index(self, job_id: str):
        """Get or create a FAISS index for a job."""
        import faiss
        if job_id not in self._indices:
            # Use inner product (cosine similarity with normalized vectors)
            index = faiss.IndexFlatIP(self._embedding_dim)
            self._indices[job_id] = index
            self._id_maps[job_id] = []
        return self._indices[job_id]

    def add_candidate(self, job_id: str, candidate_id: str, embedding: list[float]) -> bool:
        """Add a candidate embedding to the job's FAISS index."""
        if not self._faiss_available or not embedding:
            return False
        try:
            import faiss
            import numpy as np

            index = self._get_or_create_index(job_id)
            vec = np.array([embedding], dtype=np.float32)
            # Normalize for cosine similarity
            faiss.normalize_L2(vec)
            index.add(vec)
            self._id_maps[job_id].append(candidate_id)
            return True
        except Exception as e:
            logger.error(f"FAISS add failed: {e}")
            return False

    def add_batch(self, job_id: str, candidates: list[tuple[str, list[float]]]) -> int:
        """Add multiple candidates efficiently."""
        if not self._faiss_available:
            return 0
        try:
            import faiss
            import numpy as np

            embeddings = [(cid, emb) for cid, emb in candidates if emb]
            if not embeddings:
                return 0

            index = self._get_or_create_index(job_id)
            vectors = np.array([emb for _, emb in embeddings], dtype=np.float32)
            faiss.normalize_L2(vectors)
            index.add(vectors)

            for cid, _ in embeddings:
                self._id_maps[job_id].append(cid)

            return len(embeddings)
        except Exception as e:
            logger.error(f"FAISS batch add failed: {e}")
            return 0

    def search(
        self,
        job_id: str,
        query_embedding: list[float],
        top_k: int = 20,
        min_similarity: float = 0.3,
    ) -> list[SearchResult]:
        """
        Semantic search: find most similar candidates in a job's index.
        Returns candidates sorted by cosine similarity.
        """
        if not self._faiss_available or job_id not in self._indices:
            return []
        try:
            import faiss
            import numpy as np

            index = self._indices[job_id]
            id_map = self._id_maps[job_id]

            if index.ntotal == 0:
                return []

            query = np.array([query_embedding], dtype=np.float32)
            faiss.normalize_L2(query)

            k = min(top_k, index.ntotal)
            distances, indices = index.search(query, k)

            results = []
            for dist, idx in zip(distances[0], indices[0]):
                if idx < 0 or idx >= len(id_map):
                    continue
                similarity = float(dist)  # Already cosine similarity after normalization
                if similarity >= min_similarity:
                    results.append(SearchResult(
                        candidate_id=id_map[idx],
                        similarity_score=round(similarity, 4),
                        distance=float(dist),
                    ))

            return sorted(results, key=lambda r: r.similarity_score, reverse=True)
        except Exception as e:
            logger.error(f"FAISS search failed: {e}")
            return []

    def get_index_stats(self, job_id: str) -> dict:
        """Return stats about the job's FAISS index."""
        if job_id not in self._indices:
            return {"indexed": 0, "available": self._faiss_available}
        return {
            "indexed": self._indices[job_id].ntotal,
            "available": self._faiss_available,
            "job_id": job_id,
        }

    def rebuild_index(self, job_id: str, candidates: list[tuple[str, list[float]]]) -> int:
        """Completely rebuild an index (e.g., after deletions)."""
        if job_id in self._indices:
            del self._indices[job_id]
            del self._id_maps[job_id]
        return self.add_batch(job_id, candidates)

    def save_index(self, job_id: str) -> bool:
        """Persist FAISS index to disk."""
        if not self._faiss_available or job_id not in self._indices:
            return False
        try:
            import faiss
            path = os.path.join(INDEX_SAVE_PATH, f"{job_id}.faiss")
            faiss.write_index(self._indices[job_id], path)
            # Save ID map
            with open(path + ".ids", "w") as f:
                json.dump(self._id_maps[job_id], f)
            return True
        except Exception as e:
            logger.error(f"FAISS save failed: {e}")
            return False

    def load_index(self, job_id: str) -> bool:
        """Load a persisted FAISS index from disk."""
        if not self._faiss_available:
            return False
        try:
            import faiss
            path = os.path.join(INDEX_SAVE_PATH, f"{job_id}.faiss")
            if not os.path.exists(path):
                return False
            self._indices[job_id] = faiss.read_index(path)
            with open(path + ".ids") as f:
                self._id_maps[job_id] = json.load(f)
            logger.info(f"Loaded FAISS index for job {job_id}: {self._indices[job_id].ntotal} vectors")
            return True
        except Exception as e:
            logger.error(f"FAISS load failed: {e}")
            return False


# ── Singleton ─────────────────────────────────────────────────────────────────
_vector_search: Optional[VectorSearchService] = None


def get_vector_search() -> VectorSearchService:
    global _vector_search
    if _vector_search is None:
        _vector_search = VectorSearchService()
    return _vector_search
