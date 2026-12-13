"""导入真实合同标注，写入 evaluation/gold.local.json。

用法：
    cd backend
    .venv/Scripts/python evaluation/import_labels.py labels.json
    .venv/Scripts/python evaluation/import_labels.py labels.csv

格式（JSON）：
    [{"id":"REAL-001","text":"合同条款原文","expected":["R-001"],"type":"服务合同","language":"zh"}]
"""

import sys
from pathlib import Path

from app.services.evaluation import (
    LOCAL_GOLD_PATH,
    parse_label_payload,
    validate_label_cases,
    write_local_labels,
)


def main() -> None:
    if len(sys.argv) != 2:
        print("usage: python evaluation/import_labels.py <labels.json|labels.csv>")
        raise SystemExit(2)
    path = Path(sys.argv[1])
    content = path.read_bytes()
    cases = parse_label_payload(content, path.name)
    validation = validate_label_cases(cases)
    if not validation["valid"]:
        print("校验失败：")
        for error in validation["errors"]:
            print(" -", error)
        raise SystemExit(1)
    for warning in validation["warnings"]:
        print("警告:", warning)
    write_local_labels(cases)
    print(f"已写入 {LOCAL_GOLD_PATH}（{len(cases)} 条样本）")
    print("运行评估：.venv/Scripts/python evaluation/run_eval.py")


if __name__ == "__main__":
    main()
