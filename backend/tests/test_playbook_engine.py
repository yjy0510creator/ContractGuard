from app.services.playbook_engine import apply_playbook, resolve_contract_type_config
from app.services.rule_dsl import evaluate as evaluate_dsl
from app.services.rules import scan_rules
from app.services.segmenter import split_clauses


def _run(text: str, config: dict) -> tuple[list, list]:
    clauses = split_clauses(text).clauses
    hits = scan_rules(text, clauses, "服务合同")
    return apply_playbook(text, clauses, hits, config)


def test_payment_within_threshold_is_suppressed() -> None:
    text = "甲方应在验收合格后120日内支付服务费。"
    hits, adjustments = _run(text, {"max_payment_days": 180})
    assert "R-004" not in {hit.rule.id for hit in hits}
    assert any(item["rule_id"] == "R-004" and item["action"] == "suppressed" for item in adjustments)


def test_low_cap_generates_playbook_finding() -> None:
    text = "乙方累计赔偿责任不超过合同总额的50%。"
    hits, adjustments = _run(
        text,
        {"liability_cap_multiple": 1.0, "max_payment_days": 60},
    )
    assert "R-002" not in {hit.rule.id for hit in hits}
    assert "PLAYBOOK-CAP" in {hit.rule.id for hit in hits}
    assert any(item["rule_id"] == "PLAYBOOK-CAP" for item in adjustments)


def test_custom_rule_pattern_is_executed() -> None:
    text = "未经甲方书面同意，乙方不得将客户数据传输至境外。"
    hits, adjustments = _run(
        text,
        {
            "max_payment_days": 60,
            "liability_cap_multiple": 1.0,
            "custom_rules": [
                {
                    "name": "数据出境限制",
                    "description": "不得将客户数据传输至境外",
                    "pattern": "境外|出境|跨境传输",
                    "severity": "high",
                }
            ],
        },
    )
    assert "PLAYBOOK-01" in {hit.rule.id for hit in hits}
    assert any(item["rule_id"] == "PLAYBOOK-01" and item["action"] == "added" for item in adjustments)


def test_rule_dsl_composes_conditions() -> None:
    condition = {
        "all": [
            {"regex": "data"},
            {"not": {"regex": "encrypted"}},
            {"any": [{"regex": "export"}, {"regex": "overseas"}]},
        ]
    }
    assert evaluate_dsl(condition, "Customer data may be exported overseas.") is True
    assert evaluate_dsl(condition, "Customer data export is encrypted.") is False


def test_contract_type_threshold_override() -> None:
    config = {
        "max_payment_days": 60,
        "contract_type_thresholds": {"采购合同": {"max_payment_days": 90}},
    }
    assert resolve_contract_type_config(config, "采购合同")["max_payment_days"] == 90
    assert resolve_contract_type_config(config, "服务合同")["max_payment_days"] == 60


def test_preferred_jurisdiction_suppresses_finding() -> None:
    text = "因本合同引起的争议，提交甲方所在地有管辖权的人民法院。"
    hits, adjustments = _run(
        text,
        {"preferred_jurisdiction": "甲方所在地", "max_payment_days": 60},
    )
    assert "R-009" not in {hit.rule.id for hit in hits}
    assert any(item["rule_id"] == "R-009" and item["action"] == "suppressed" for item in adjustments)
