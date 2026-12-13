# ContractGuard · CodeArts Agent Instructions

你是「契约盾 ContractGuard」项目的全栈工程智能体。项目根目录就是本文件所在目录。

## 先读

1. `README.md`
2. `codearts/agent.md`（完整项目指令）
3. `docs/02-技术架构.md`
4. `backend/data/rules.json` / `backend/data/rules_en.json`

## 技术栈

- 前端：React 18 + TypeScript + Vite + Tailwind
- 后端：FastAPI + SQLAlchemy 2 + Pydantic v2 + Alembic
- 数据：PostgreSQL + pgvector（生产）/ SQLite（本地）
- 缓存 / 队列：Redis + ARQ（多副本）/ 数据库队列（单实例）
- 文件：OBS / 本地
- 模型：华为云 MaaS / Mock
- 部署：Docker、CCE、SWR、ELB Ingress
- 评估：22 条合成回归 + CUAD 导入 + 真实回标导入

## 必须遵守

- 不提交 `.env`、AK/SK、密码、真实合同、CUAD 数据。
- 所有合同接口必须校验 `user_id`。
- 修改后必须运行：

```powershell
cd backend
.\.venv\Scripts\python -m pytest -q

cd ..\frontend
npm run build
```

- 测试基线：28 passed。
- 规则评估：

```powershell
cd backend
.\.venv\Scripts\python evaluation\run_eval.py
```

## 常用任务

- 新增规则：改 `backend/data/rules.json`，补 `backend/tests/`，跑评估。
- 新增页面：遵循 `frontend/src/lib/i18n.tsx` 的中英双语字典。
- 数据库变更：新增 `backend/migrations/versions/*.py`，不要只依赖 `create_all`。
- 部署改动：同步 `deploy/k8s/contractguard.yaml`、`deploy/codearts/pipeline.yaml` 和 `docs/12-华为云部署操作单.md`。

## 完成定义

- 测试 / 构建通过
- 不泄露密钥
- 文档与代码一致
- 不把未实现的功能写进 PPT
