"""华为云连通性预检。只读取环境变量，不把密钥写入文件。

PowerShell 示例：
  $env:RDS_HOST="..."
  $env:RDS_PASSWORD="..."
  $env:REDIS_URL="redis://:password@host:6379/0"
  $env:MAAS_BASE_URL="https://.../v1"
  $env:MAAS_API_KEY="..."
  $env:MAAS_MODEL="..."
  python scripts/cloud_preflight.py
"""

import os
import sys
from urllib.parse import quote

import httpx
import psycopg
import redis

PLACEHOLDERS = ("你的", "本地输入", "填写", "CHANGE_ME", "xxxxx")


def _missing(value: str) -> bool:
    return not value or any(marker in value for marker in PLACEHOLDERS)


def check_rds() -> bool:
    host = os.getenv("RDS_HOST", "")
    if _missing(host) or not host.isascii():
        print("RDS: SKIP — 请把 RDS_HOST 换成控制台里的真实内网地址")
        return False
    password = os.getenv("RDS_PASSWORD", "")
    if _missing(password):
        print("RDS: SKIP — 请把 RDS_PASSWORD 换成真实密码（只在本地输入）")
        return False
    try:
        with psycopg.connect(
            host=host,
            port=int(os.getenv("RDS_PORT", "5432")),
            dbname=os.getenv("RDS_DB", "contractguard"),
            user=os.getenv("RDS_USER", "contractguard"),
            password=os.getenv("RDS_PASSWORD", ""),
            connect_timeout=8,
        ) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT extversion FROM pg_extension WHERE extname='vector'"
                )
                row = cur.fetchone()
                print("RDS: connected")
                print("RDS pgvector:", row[0] if row else "MISSING")
                cur.execute("SELECT count(*) FROM contracts")
                print("RDS contracts:", cur.fetchone()[0])
        return bool(row)
    except Exception as exc:  # noqa: BLE001
        print("RDS: FAIL", exc)
        return False


def check_redis() -> bool:
    url = os.getenv("REDIS_URL", "")
    if _missing(url):
        # 允许分开配置，避免密码里的 @ / : 破坏 URL。
        host = os.getenv("REDIS_HOST", "")
        if _missing(host):
            print("Redis: SKIP — 请配置 REDIS_URL 或 REDIS_HOST")
            return False
        port = os.getenv("REDIS_PORT", "6379")
        password = os.getenv("REDIS_PASSWORD", "")
        url = f"redis://:{quote(password, safe='')}@{host}:{port}/0"
    try:
        client = redis.Redis.from_url(url, socket_connect_timeout=5)
        print("Redis:", client.ping())
        return True
    except Exception as exc:  # noqa: BLE001
        print("Redis: FAIL", exc)
        return False


def check_maas() -> bool:
    base = os.getenv("MAAS_BASE_URL", "").rstrip("/")
    key = os.getenv("MAAS_API_KEY", "")
    model = os.getenv("MAAS_MODEL", "")
    if _missing(base) or _missing(key) or _missing(model):
        print("MaaS: SKIP — 请填真实的 MAAS_BASE_URL / API_KEY / MODEL")
        return True
    if not base.isascii():
        print("MaaS: FAIL — MAAS_BASE_URL 必须是 ASCII URL，不能是中文占位符")
        return False
    try:
        response = httpx.post(
            f"{base}/chat/completions",
            headers={"Authorization": f"Bearer {key}"},
            json={
                "model": model,
                "messages": [{"role": "user", "content": "Reply with OK only."}],
                "max_tokens": 8,
            },
            timeout=30,
        )
        response.raise_for_status()
        print("MaaS: OK", response.json()["choices"][0]["message"]["content"][:40])
        return True
    except Exception as exc:  # noqa: BLE001
        print("MaaS: FAIL", exc)
        return False


if __name__ == "__main__":
    results = [check_rds(), check_redis(), check_maas()]
    print("RESULT:", "PASS" if all(results) else "FAIL")
    sys.exit(0 if all(results) else 1)
