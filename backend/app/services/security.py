import time
from typing import Any

from fastapi import HTTPException, Request, status

from .cache import cache


def client_ip(request: Request) -> str:
    # 生产在 ELB/Ingress 后面时，优先取代理写入的转发地址。
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",", 1)[0].strip()
    return request.client.host if request.client else "unknown"


def rate_limit(
    request: Request,
    namespace: str,
    limit: int,
    window_seconds: int,
    *,
    identity: str = "",
) -> None:
    """基于 Redis / 内存的固定窗口限流，超限返回 429。"""
    bucket = int(time.time() // window_seconds)
    key = f"rate:{namespace}:{identity or client_ip(request)}:{bucket}"
    if cache.incr(key, ttl=window_seconds + 2) > limit:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="请求过于频繁，请稍后重试",
            headers={"Retry-After": str(window_seconds)},
        )


def check_runtime_security() -> list[str]:
    """启动时检查不安全的默认配置，返回警告；生产环境默认值直接拒绝。"""
    from ..config import settings

    warnings: list[str] = []
    secret = settings.secret_key or ""
    production = settings.app_env.lower() in {"prod", "production"}
    insecure = (
        secret == "contractguard-dev-secret-change-in-production"
        or secret.startswith("please-change")
        or "CHANGE_ME" in secret
        or len(secret) < 32
    )
    if insecure:
        message = "SECRET_KEY 仍是默认值或长度不足 32 位"
        if production:
            raise RuntimeError(f"拒绝启动：{message}")
        warnings.append(message)
    if production and settings.demo_mode:
        warnings.append("生产环境仍开启 DEMO_MODE，请确认这是有意配置")
    return warnings


def security_headers(response: Any) -> None:
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
