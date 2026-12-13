import uuid
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import HTTPException
from starlette.requests import Request

from app.auth import ALGORITHM
from app.config import settings
from app.services.evaluation import parse_label_payload, validate_label_cases
from app.services.parser import ParseError, parse_document
from app.services.security import rate_limit


def _request() -> Request:
    return Request(
        {
            "type": "http",
            "method": "POST",
            "path": "/",
            "headers": [],
            "client": ("203.0.113.7", 12345),
        }
    )


def test_security_headers_are_present() -> None:
    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app) as client:
        response = client.get("/api/health")
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"


def test_file_magic_is_validated() -> None:
    try:
        parse_document("fake.pdf", b"<html>not a pdf</html>")
    except ParseError as exc:
        assert "PDF" in str(exc)
    else:
        raise AssertionError("invalid PDF should be rejected")

    try:
        parse_document("fake.docx", b"not a zip")
    except ParseError as exc:
        assert "DOCX" in str(exc)
    else:
        raise AssertionError("invalid DOCX should be rejected")


def test_rate_limit_blocks_after_limit() -> None:
    namespace = f"test-{uuid.uuid4().hex}"
    request = _request()
    rate_limit(request, namespace, 2, 60, identity="same-user")
    rate_limit(request, namespace, 2, 60, identity="same-user")
    try:
        rate_limit(request, namespace, 2, 60, identity="same-user")
    except HTTPException as exc:
        assert exc.status_code == 429
    else:
        raise AssertionError("third request should be rate limited")


def test_token_type_is_checked() -> None:
    from fastapi.testclient import TestClient

    from app.main import app

    payload = {
        "sub": "1",
        "iat": datetime.now(timezone.utc),
        "exp": datetime.now(timezone.utc) + timedelta(minutes=5),
        "iss": "contractguard",
        "typ": "refresh",
    }
    token = jwt.encode(payload, settings.secret_key, algorithm=ALGORITHM)
    with TestClient(app) as client:
        response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 401


def test_label_import_schema() -> None:
    cases = parse_label_payload(
        b'[{"id":"REAL-001","text":"The Supplier assumes unlimited liability.",'
        b'"expected":["R-001"],"type":"Service Agreement","language":"en"}]',
        "labels.json",
    )
    assert cases[0]["expected"] == ["R-001"]
    assert validate_label_cases(cases)["valid"] is True
