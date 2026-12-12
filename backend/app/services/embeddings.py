import hashlib
import math
import re

import httpx

from ..config import settings

TOKEN_RE = re.compile(r"[a-zA-Z0-9_]+|[\u4e00-\u9fff]+")
DIM = max(64, int(settings.embedding_dim))


def _tokens(text: str) -> list[str]:
    tokens: list[str] = []
    for match in TOKEN_RE.finditer((text or "").lower()):
        chunk = match.group(0)
        if chunk.isascii():
            tokens.append(chunk)
            continue
        tokens.append(chunk)
        tokens.extend(chunk[i : i + 2] for i in range(max(0, len(chunk) - 1)))
    return tokens


def _normalize(vector: list[float]) -> list[float]:
    norm = math.sqrt(sum(value * value for value in vector))
    if norm <= 1e-9:
        return vector
    return [round(value / norm, 8) for value in vector]


class MockEmbedder:
    """无外部依赖的确定性哈希向量。

    对合同条款这种短文本，char/word n-gram 哈希 + 余弦足以做“相似条款”
    召回；它不是语义模型，但可离线复现，且与 pgvector 的存储/查询接口一致。
    """

    name = "mock"
    dim = DIM

    def embed(self, texts: list[str]) -> list[list[float]]:
        vectors: list[list[float]] = []
        for text in texts:
            vector = [0.0] * self.dim
            for token in _tokens(text):
                digest = hashlib.blake2b(token.encode("utf-8"), digest_size=8).digest()
                hashed = int.from_bytes(digest, "big")
                index = hashed % self.dim
                sign = 1.0 if (hashed >> 8) & 1 else -1.0
                weight = 1.0 if len(token) > 1 else 0.5
                vector[index] += sign * weight
            vectors.append(_normalize(vector))
        return vectors


class MaaSEmbedder:
    name = "maas"

    def __init__(self) -> None:
        self.model = settings.embedding_model
        self.dim = DIM
        self.fallback = MockEmbedder()

    def embed(self, texts: list[str]) -> list[list[float]]:
        try:
            url = settings.embedding_base_url.rstrip("/") + "/embeddings"
            response = httpx.post(
                url,
                headers={"Authorization": f"Bearer {settings.embedding_api_key}"},
                json={"model": self.model, "input": texts},
                timeout=30,
            )
            response.raise_for_status()
            data = response.json()["data"]
            vectors = [_normalize([float(v) for v in item["embedding"]]) for item in data]
            if vectors and len(vectors[0]) == self.dim:
                return vectors
            return self.fallback.embed(texts)
        except Exception:  # noqa: BLE001
            return self.fallback.embed(texts)


def get_embedder() -> MockEmbedder | MaaSEmbedder:
    if (
        settings.embedding_provider.lower() == "maas"
        and settings.embedding_api_key
        and settings.embedding_base_url
    ):
        return MaaSEmbedder()
    return MockEmbedder()


def cosine(a: list[float], b: list[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    return round(dot / max(1e-9, na * nb), 4)
