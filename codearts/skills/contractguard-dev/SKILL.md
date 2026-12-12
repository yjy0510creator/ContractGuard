---
name: contractguard-dev
description: 在契约盾 ContractGuard 仓库内进行需求拆解、代码生成、测试与问题修复。适用于新增审查规则、调整前端页面、修复 API 或补充文档。
---

# 契约盾开发 Skill

## 何时使用

当任务涉及本仓库的以下任一内容时使用：

- 新增 / 修改合同风险规则
- 调整审查流程、评分算法、Mock / MaaS 适配
- 修改 React 页面、组件、设计系统
- 修复 API、数据库模型、权限或部署问题

## 先读这些文件

1. `README.md`：项目定位、启动方式、比赛要求映射
2. `backend/app/services/analyzer.py`：审查主流程
3. `backend/app/services/rules.py` + `backend/data/rules.json`：规则引擎
4. `frontend/src/lib/types.ts`：前后端契约
5. `docs/02-技术架构.md`：架构与边界

## 标准操作

### 新增一条风险规则

1. 在 `backend/data/rules.json` 追加对象，字段必须完整：
   `id / title / category / severity / description / patterns / absence_patterns / suggestion / negotiation / fallback / legal_basis / tags / contract_types`
2. `patterns` 使用 Python 正则；避免过宽导致误报，先用 `backend/data/samples` 里的合同回归。
3. 运行：
   ```bash
   cd backend
   .venv/Scripts/python -m pytest -q
   .venv/Scripts/python -c "from app.services.rules import load_rules; print(len(load_rules()))"
   ```
4. 在 `docs/01-产品方案.md` 的规则清单里同步说明。

### 修改前端页面

1. 先看 `src/index.css` 的 tokens 与现有组件（`Badges`、`RiskGauge`、`RichText`）。
2. 新页面必须复用 `AppShell`，保持 `card`、`btn-primary`、`eyebrow` 等类名。
3. 运行 `npm run build`，确保 TypeScript 无错误。
4. 用 Playwright 截图检查 1440px 与 390px 两个宽度。

### 修复后端问题

1. 复现：写一个最小 pytest 或 curl 请求。
2. 读完整 traceback，定位到具体文件/行。
3. 修复后补一条回归测试，避免再次发生。
4. 不吞异常；对外返回可读中文错误，对内保留日志。

## 验收命令

```bash
# 后端
cd backend
.venv/Scripts/python -m pytest -q

# 前端
cd frontend
npm run build

# 健康检查
curl http://127.0.0.1:8000/api/health
```

## 红线

- 不修改合同原文来“美化”审查结果。
- 不把 Mock 结果伪装成 MaaS 结果；`provider` 字段必须真实。
- 不引入需要付费且未在文档中说明的依赖。
- 不在前端硬编码演示账号密码以外的密钥。
