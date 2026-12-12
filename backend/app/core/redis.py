import redis.asyncio as aioredis
from app.core.config import settings
import json
import logging
from typing import Any, Optional

logger = logging.getLogger(__name__)

_redis_client: Optional[aioredis.Redis] = None


async def get_redis() -> aioredis.Redis:
    global _redis_client
    if _redis_client is None:
        _redis_client = aioredis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
            max_connections=50,
        )
    return _redis_client


async def close_redis() -> None:
    global _redis_client
    if _redis_client:
        await _redis_client.close()
        _redis_client = None


class CacheManager:
    def __init__(self, client: aioredis.Redis):
        self.client = client

    async def get(self, key: str) -> Optional[Any]:
        val = await self.client.get(key)
        if val:
            try:
                return json.loads(val)
            except json.JSONDecodeError:
                return val
        return None

    async def set(self, key: str, value: Any, ttl: int = settings.REDIS_EXPIRE_SECONDS) -> None:
        serialized = json.dumps(value) if not isinstance(value, str) else value
        await self.client.setex(key, ttl, serialized)

    async def delete(self, key: str) -> None:
        await self.client.delete(key)

    async def exists(self, key: str) -> bool:
        return await self.client.exists(key) > 0

    async def publish(self, channel: str, message: Any) -> None:
        msg = json.dumps(message) if not isinstance(message, str) else message
        await self.client.publish(channel, msg)

    async def increment(self, key: str, amount: int = 1, ttl: int = 86400) -> int:
        val = await self.client.incr(key, amount)
        await self.client.expire(key, ttl)
        return val


async def get_cache() -> CacheManager:
    client = await get_redis()
    return CacheManager(client)
