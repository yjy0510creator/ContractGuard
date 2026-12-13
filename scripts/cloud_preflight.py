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

import httpx
import psycopg
import redis


def check_rds() -> bool:
    try:
        with psycopg.connect(
            host=os.getenv("RDS_HOST", ""),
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
    try:
        client = redis.Redis.from_url(
            os.getenv("REDIS_URL", ""), socket_connect_timeout=5
        )
        print("Redis:", client.ping())
        return True
    except Exception as exc:  # noqa: BLE001
        print("Redis: FAIL", exc)
        return False


def check_maas() -> bool:
    base = os.getenv("MAAS_BASE_URL", "").rstrip("/")
    key = os.getenv("MAAS_API_KEY", "")
    model = os.getenv("MAAS_MODEL", "")
    if not (base and key and model):
        print("MaaS: SKIP (MAAS_BASE_URL / MAAS_API_KEY / MAAS_MODEL not set)")
        return True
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
