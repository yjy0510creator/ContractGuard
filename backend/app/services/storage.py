import re
import uuid
from pathlib import Path

from ..config import settings


def safe_filename(filename: str) -> str:
    name = Path(filename).name
    name = re.sub(r"[^\w\u4e00-\u9fff.\-]+", "_", name, flags=re.UNICODE)
    return name[:120] or "contract.txt"


def _save_obs(user_id: int, suffix: str, content: bytes) -> str:
    """华为云 OBS 存储适配器（按需安装 esdk-obs-python）。

    只在 STORAGE_BACKEND=obs 时启用；本地演示无需安装 OBS SDK。
    """
    try:
        from obs import ObsClient  # type: ignore[import-not-found]
    except ImportError as exc:  # pragma: no cover
        raise RuntimeError(
            "已配置 OBS 存储但未安装 SDK，请执行：pip install -r requirements-obs.txt"
        ) from exc

    client = ObsClient(
        access_key_id=settings.obs_ak,
        secret_access_key=settings.obs_sk,
        server=settings.obs_endpoint,
    )
    key = f"contracts/{user_id}/{uuid.uuid4().hex}{suffix}"
    response = client.putContent(settings.obs_bucket, key, content)
    if response.status >= 300:
        raise RuntimeError(f"OBS 上传失败：{response.status}")
    return f"obs://{settings.obs_bucket}/{key}"


def save_upload(user_id: int, filename: str, content: bytes) -> str:
    """保存上传文件，返回可持久化的路径。

    本地模式返回绝对路径；OBS 模式返回 obs://bucket/key。
    """
    suffix = Path(filename).suffix.lower() or ".txt"
    if settings.storage_backend.lower() == "obs":
        return _save_obs(user_id, suffix, content)

    folder = settings.upload_path / str(user_id)
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / f"{uuid.uuid4().hex}{suffix}"
    target.write_bytes(content)
    return str(target)
