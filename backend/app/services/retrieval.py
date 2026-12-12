import math
import re
from collections import Counter
from dataclasses import dataclass
from typing import Any

from .grounding import grounding_score, normalize

TOKEN_RE = re.compile(r"[a-zA-Z0-9_]+|[\u4e00-\u9fff]+")

# 轻量法律同义词扩展，用于查询侧，不引入额外模型依赖。
SYNONYMS = {
    "付款": ["支付", "账期", "结算", "回款", "发票"],
    "赔偿": ["责任", "损失", "赔付", "上限"],
    "责任": ["赔偿", "损失", "连带"],
    "解除": ["终止", "退出", "解除权"],
    "终止": ["解除", "到期", "退出"],
    "知识产权": ["著作权", "成果", "代码", "专利"],
    "保密": ["秘密", "保密义务", "披露"],
    "数据": ["个人信息", "泄露", "安全事件", "合规"],
    "管辖": ["仲裁", "法院", "争议"],
    "违约": ["违约金", "罚金", "逾期"],
    "验收": ["交付", "合格", "测试"],
    "续约": ["续期", "自动延期", "到期"],
}


def tokenize(text: str, expand: bool = False) -> list[str]:
    tokens: list[str] = []
    for match in TOKEN_RE.finditer((text or "").lower()):
        chunk = match.group(0)
        if chunk.isascii():
            tokens.append(chunk)
            continue
        if len(chunk) <= 6:
            tokens.append(chunk)
        tokens.extend(chunk[i : i + 2] for i in range(max(0, len(chunk) - 1)))
    if expand:
        extra: list[str] = []
        for token in tokens:
            extra.extend(SYNONYMS.get(token, []))
        tokens.extend(extra)
    return tokens


@dataclass
class SearchHit:
    clause: Any
    score: float


class BM25Index:
    """条款级 BM25：不依赖向量库，适合单合同强定位问答。"""

    def __init__(self, clauses: list[Any], k1: float = 1.5, b: float = 0.75):
        self.clauses = clauses
        self.k1 = k1
        self.b = b
        self.docs = [
            tokenize(f"{getattr(clause, 'heading', '')}\n{getattr(clause, 'text', '')}")
            for clause in clauses
        ]
        self.doc_len = [len(doc) for doc in self.docs]
        self.avgdl = sum(self.doc_len) / max(1, len(self.doc_len))
        self.tf = [Counter(doc) for doc in self.docs]
        self.df: Counter[str] = Counter()
        for doc in self.docs:
            self.df.update(set(doc))
        self.n = len(self.docs)

    def _idf(self, token: str) -> float:
        df = self.df.get(token, 0)
        return math.log(1 + (self.n - df + 0.5) / (df + 0.5))

    def search(self, query: str, top_k: int = 4) -> list[SearchHit]:
        q_tokens = tokenize(query, expand=True)
        if not q_tokens or not self.clauses:
            return []
        scores: list[float] = []
        for index, tf in enumerate(self.tf):
            score = 0.0
            dl = self.doc_len[index]
            for token in q_tokens:
                freq = tf.get(token, 0)
                if not freq:
                    continue
                idf = self._idf(token)
                denom = freq + self.k1 * (1 - self.b + self.b * dl / max(1.0, self.avgdl))
                score += idf * (freq * (self.k1 + 1)) / max(0.001, denom)
            scores.append(score)
        ranked = sorted(range(len(scores)), key=lambda i: -scores[i])
        hits = [
            SearchHit(clause=self.clauses[i], score=round(scores[i], 3))
            for i in ranked[:top_k]
            if scores[i] > 0
        ]
        # 标题命中的条款通常比正文偶然命中更相关，做一点轻量加权。
        query_terms = set(tokenize(query))
        for hit in hits:
            heading_terms = set(tokenize(getattr(hit.clause, "heading", "")))
            if query_terms & heading_terms:
                hit.score = round(hit.score * 1.15, 3)
        hits.sort(key=lambda item: -item.score)
        return hits


def verified_quote(quote: str, clause_text: str) -> tuple[str, float, bool]:
    """校验模型引用是否真在条款里；不合格时退回条款原文片段。"""
    score = grounding_score(quote, clause_text)
    candidate = (quote or "").strip().rstrip("…").rstrip(".").strip()
    if score >= 0.55 and candidate and normalize(candidate) in normalize(clause_text):
        return quote, score, True
    fallback = clause_text[:220] + ("…" if len(clause_text) > 220 else "")
    return fallback, score, False
