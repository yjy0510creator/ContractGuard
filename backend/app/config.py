from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"), env_file_encoding="utf-8", extra="ignore"
    )

    app_name: str = "契约盾 ContractGuard"
    app_env: str = "development"
    api_prefix: str = "/api"
    secret_key: str = "contractguard-dev-secret-change-in-production"
    access_token_expire_minutes: int = 60 * 12
    max_upload_mb: int = 20
    login_rate_limit: int = 10
    upload_rate_limit: int = 30

    database_url: str = f"sqlite:///{(BASE_DIR / 'data' / 'contractguard.db').as_posix()}"
    redis_url: str = ""
    queue_backend: str = "db"  # db | arq
    upload_dir: str = str(BASE_DIR / "data" / "uploads")

    # local | obs
    storage_backend: str = "local"
    obs_endpoint: str = ""
    obs_bucket: str = ""
    obs_ak: str = ""
    obs_sk: str = ""

    # mock | maas
    llm_provider: str = "mock"
    llm_base_url: str = ""
    llm_api_key: str = ""
    llm_model: str = "deepseek-v3"
    llm_timeout: int = 60

    # 向量检索：mock（本地确定性哈希向量）| maas（OpenAI 兼容 embeddings）
    embedding_provider: str = "mock"
    embedding_base_url: str = ""
    embedding_api_key: str = ""
    embedding_model: str = "bge-m3"
    embedding_dim: int = 256

    demo_mode: bool = True
    allow_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8080"

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.allow_origins.split(",") if origin.strip()]

    @property
    def upload_path(self) -> Path:
        path = Path(self.upload_dir)
        if not path.is_absolute():
            path = BASE_DIR / path
        path.mkdir(parents=True, exist_ok=True)
        return path


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
