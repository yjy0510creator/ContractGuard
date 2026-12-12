import json
import threading
import time
from typing import Any

from ..config import settings

try:
    import redis
except ImportError:  # pragma: no cover
    redis = None  # type: ignore[assignment]


class Cache:
    """Redis 优先、进程内降级的轻量缓存。

    演示环境不强制依赖 Redis；生产环境配置 REDIS_URL 后，
    仪表盘缓存与问答限流会自动切换到华为云 Redis（DCS）。
    """

    def __init__(self) -> None:
        self._client = None
        self._memory: dict[str, tuple[float, str]] = {}
        self._lock = threading.Lock()
        if settings.redis_url and redis is not None:
            try:
                client = redis.Redis.from_url(
                    settings.redis_url,
                    decode_responses=True,
                    socket_connect_timeout=1.5,
                    socket_timeout=1.5,
                )
                client.ping()
                self._client = client
            except Exception:  # noqa: BLE001
                self._client = None

    @property
    def backend(self) -> str:
        return "redis" if self._client is not None else "memory"

    def get_json(self, key: str) -> Any | None:
        if self._client is not None:
            raw = self._client.get(key)
            return json.loads(raw) if raw else None
        with self._lock:
            item = self._memory.get(key)
            if not item:
                return None
            expires_at, raw = item
            if expires_at < time.time():
                self._memory.pop(key, None)
                return None
            return json.loads(raw)

    def set_json(self, key: str, value: Any, ttl: int = 30) -> None:
        raw = json.dumps(value, ensure_ascii=False)
        if self._client is not None:
            self._client.setex(key, ttl, raw)
            return
        with self._lock:
            self._memory[key] = (time.time() + ttl, raw)

    def delete(self, key: str) -> None:
        if self._client is not None:
            self._client.delete(key)
            return
        with self._lock:
            self._memory.pop(key, None)

    def incr(self, key: str, ttl: int = 60) -> int:
        if self._client is not None:
            value = int(self._client.incr(key))
            if value == 1:
                self._client.expire(key, ttl)
            return value
        with self._lock:
            expires_at, raw = self._memory.get(key, (0.0, "0"))
            if expires_at < time.time():
                raw = "0"
            value = int(raw) + 1
            self._memory[key] = (time.time() + ttl, str(value))
            return value


cache = Cache()
