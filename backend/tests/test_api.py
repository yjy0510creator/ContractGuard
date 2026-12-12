from fastapi.testclient import TestClient

from app.main import app


def _client() -> TestClient:
    return TestClient(app)


def _login(client: TestClient) -> dict[str, str]:
    response = client.post(
        "/api/auth/login",
        json={"email": "demo@contractguard.cn", "password": "Demo@2026"},
    )
    assert response.status_code == 200, response.text
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_health_and_rules() -> None:
    with _client() as client:
        health = client.get("/api/health")
        assert health.status_code == 200
        assert health.json()["status"] == "ok"

        rules = client.get("/api/rules")
        assert rules.status_code == 200
        assert len(rules.json()) >= 20


def test_dashboard_and_contracts() -> None:
    with _client() as client:
        headers = _login(client)
        dashboard = client.get("/api/dashboard/summary", headers=headers)
        assert dashboard.status_code == 200, dashboard.text
        data = dashboard.json()
        assert data["total_contracts"] >= 4
        assert data["total_findings"] > 0
        assert len(data["trend"]) == 7

        contracts = client.get("/api/contracts", headers=headers)
        assert contracts.status_code == 200
        items = contracts.json()
        assert len(items) >= 4
        target = next(item for item in items if item["risk_level"] == "critical")
        detail = client.get(f"/api/contracts/{target['id']}", headers=headers)
        assert detail.status_code == 200
        payload = detail.json()
        assert len(payload["clauses"]) >= 10
        assert len(payload["findings"]) >= 5
        assert payload["summary"]
        assert payload["findings"][0]["grounding_score"] >= 0.55
        similar = client.get(
            f"/api/contracts/{target['id']}/similar",
            headers=headers,
            params={"clause_id": payload["findings"][0]["clause_id"], "limit": 3},
        )
        assert similar.status_code == 200
        assert isinstance(similar.json(), list)


def test_chat_and_report() -> None:
    with _client() as client:
        headers = _login(client)
        contracts = client.get("/api/contracts", headers=headers).json()
        contract_id = contracts[0]["id"]

        chat = client.post(
            f"/api/contracts/{contract_id}/chat",
            headers=headers,
            json={"question": "这份合同最大的风险是什么？"},
        )
        assert chat.status_code == 200, chat.text
        body = chat.json()
        assert body["answer"]
        assert body["citations"]

        report = client.get(f"/api/contracts/{contract_id}/report", headers=headers)
        assert report.status_code == 200
        assert "合同风险审查报告" in report.json()["markdown"]

        markdown = client.get(f"/api/contracts/{contract_id}/report.md", headers=headers)
        assert markdown.status_code == 200
        assert "不构成正式法律意见" in markdown.text


def test_evaluation_dashboard() -> None:
    with _client() as client:
        headers = _login(client)
        result = client.get("/api/evaluation", headers=headers)
        assert result.status_code == 200, result.text
        data = result.json()
        assert data["cases"] == 22
        assert data["dataset"] == "synthetic-regression-v1"
        assert data["precision"] >= 0.9
        assert data["grounding_coverage"] >= 0.9
        assert len(data["details"]) == 22


def test_precedent_library() -> None:
    with _client() as client:
        headers = _login(client)
        result = client.get(
            "/api/precedents", headers=headers, params={"q": "无限责任", "limit": 5}
        )
        assert result.status_code == 200, result.text
        data = result.json()
        assert data["stats"]["clauses"] > 0
        assert data["stats"]["contracts"] >= 4
        assert data["items"]
        assert data["items"][0]["similarity"] > 0


def test_playbook_and_compare() -> None:
    with _client() as client:
        headers = _login(client)
        playbook = client.get("/api/playbook", headers=headers)
        assert playbook.status_code == 200
        assert playbook.json()["risk_appetite"] == "balanced"

        contracts = client.get("/api/contracts", headers=headers).json()
        revised = next(item for item in contracts if "修订版" in item["title"])
        baseline = next(
            item
            for item in contracts
            if item["title"] == "恒泰商业集团 SaaS 服务采购合同"
        )
        compare = client.get(
            f"/api/contracts/{revised['id']}/compare/{baseline['id']}", headers=headers
        )
        assert compare.status_code == 200
        data = compare.json()
        assert data["score_delta"] > 0
        assert data["resolved"]
        assert "clause_changes" in data
        assert data["clause_changes"]["summary"]["modified"] > 0
