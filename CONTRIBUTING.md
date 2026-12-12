# 贡献指南

感谢你关注契约盾 ContractGuard。本项目是第十一届华为 ICT 大赛参赛作品，同时以 Apache-2.0 协议开源。

## 开发环境

```bash
# 后端
cd backend
python -m venv .venv
.venv/Scripts/pip install -r requirements.txt   # Windows
# source .venv/bin/activate && pip install -r requirements.txt  # macOS/Linux
.venv/Scripts/python -m uvicorn app.main:app --reload --port 8000

# 前端
cd frontend
npm install
npm run dev
```

## 提交前检查

```bash
cd backend && .venv/Scripts/python -m pytest -q
cd frontend && npm run build
```

## 提交规范

- `feat:` 新功能
- `fix:` 修复
- `docs:` 文档
- `test:` 测试
- `refactor:` 重构
- `chore:` 构建 / 依赖

## 新增规则

新增审查规则时，请同时提供：

1. `backend/data/rules.json` 中的完整规则对象；
2. 至少一份能触发该规则的示例合同（脱敏）；
3. 规则说明与法律依据；
4. 对现有示例合同的回归结果（避免误报）。

## 安全

- 不要提交真实合同、客户数据、AK/SK、数据库密码。
- 示例合同均为虚构，仅用于演示。
- 发现安全问题请通过私密渠道联系维护者，不要直接开公开 Issue。

## 行为准则

尊重、专业、对事不对人。欢迎不同背景的贡献者。
