import os
from urllib.parse import urlparse

import httpx
import psycopg
import redis

db_url = os.environ["DATABASE_URL"]
parsed = urlparse(db_url.replace("postgresql+psycopg://", "postgresql://"))
print("DATABASE_HOST", parsed.hostname, parsed.port)
with psycopg.connect(db_url.replace("postgresql+psycopg://", "postgresql://")) as conn:
    db, host = conn.execute("select current_database(), inet_server_addr()").fetchone()
    version = conn.execute("show server_version").fetchone()[0]
    ext = conn.execute(
        "select extversion from pg_extension where extname='vector'"
    ).fetchone()
    contracts = conn.execute("select count(*) from contracts").fetchone()[0]
    print("RDS_DATABASE", db)
    print("RDS_SERVER_IP", host)
    print("RDS_SERVER_VERSION", version)
    print("RDS_PGVECTOR", ext[0] if ext else "MISSING")
    print("RDS_CONTRACTS", contracts)

redis_url = os.environ["REDIS_URL"]
parsed_redis = urlparse(redis_url)
print("REDIS_HOST", parsed_redis.hostname, parsed_redis.port)
client = redis.from_url(redis_url)
print("REDIS_PING", client.ping())
info = client.info("server")
print("REDIS_VERSION", info.get("redis_version"))

health = httpx.get("http://127.0.0.1:8000/api/health", timeout=10).json()
print("APP_HEALTH", health)
