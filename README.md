# 契约盾 ContractGuard

> 让每一份合同，都有人替你较真。

面向中小企业的 **AI 合同风险管家**。上传合同，90 秒内获得条款级风险清单、可落地的修订建议、谈判话术与让步底线，并用版本对比确认风险是否真正被解决。

第十一届华为 ICT 大赛 · 「基于华为云产品打造 AI 创新应用」赛题参赛作品。

![产品首页](assets/screenshots/01-landing.png)

---

## 目录

- [为什么做](#为什么做)
- [产品是什么](#产品是什么)
- [核心能力](#核心能力)
- [5 分钟演示路线](#5-分钟演示路线)
- [技术架构](#技术架构)
- [快速开始](#快速开始)
- [华为云部署与 CodeArts](#华为云部署与-codearts)
- [大赛要求映射](#大赛要求映射)
- [项目结构](#项目结构)
- [测试与质量](#测试与质量)
- [开源协议](#开源协议)

---

## 为什么做

中小企业的合同审查长期处于「三无」状态：

- **没有专职法务**：销售、采购、项目负责人自己看合同，风险靠经验。
- **没有预算**：外部律师单份合同审查费用通常在数千元量级，重大合同更高。
- **没有时间**：一份 20 页的合同逐条读、逐条改，往往要 3–7 天，业务等不起。

而合同里的风险，往往在签字后才开始计费：

> “甲方有权随时解除，无需承担任何责任。”
>
> “乙方就本合同项下义务承担无限连带责任。”
>
> “乙方为履行本合同所形成的一切成果，知识产权归甲方所有。”

这些条款在签约时只是几行字，却可能在一次交付延期、一次数据事件后，变成几十万甚至上百万的赔付。

**契约盾要做的，不是替用户“聊两句合同”，而是把一份合同改到能签。**

---

## 产品是什么

契约盾是一个可运行的 B2B SaaS 原型，由三层构成：

| 层 | 做什么 | 为什么重要 |
| --- | --- | --- |
| **规则引擎** | 22 条高频合同风险规则，覆盖责任、付款、知识产权、终止、数据、争议等 17 个类别 | 查得全、说得清、可解释、可配置 |
| **法律大模型** | 结合上下文解释风险、生成修订文本、谈判话术与让步底线 | 把“有风险”翻译成“怎么改、怎么谈” |
| **交付工作台** | 风险清单、原文对照、谈判作战卡、合同问答、版本对比、报告导出 | 让业务人员真正能用、能交付 |

产品内置 **Mock 离线推理**：没有华为云 MaaS API Key 也能完整演示；配置 Key 后自动切换到华为云 MaaS，失败时自动回退，保证答辩现场不中断。

---

## 核心能力

| 能力 | 说明 |
| --- | --- |
| **双引擎审查** | 规则引擎负责确定性风险召回，大模型负责语义、上下文与例外情况，避免“黑盒一句话” |
| **条款级定位** | 每项风险都有原文坐标、命中片段、置信度与规则编号，点击即可定位 |
| **可执行修订** | 给出可直接替换的修订文本，而不是“建议关注” |
| **谈判作战卡** | 每项高风险都有谈判话术与 fallback 底线，初级业务也能完成专业沟通 |
| **企业专属 Playbook** | 风险偏好、责任上限、付款账期、管辖地、禁用规则、自定义规则均可配置 |
| **合同问答** | 只基于合同原文回答，引用条款编号，不确定时明确说“合同中未约定” |
| **版本对比** | V1 → V2 自动对比已解决 / 仍存在 / 新引入风险，评分变化一目了然 |
| **审查留痕** | 审查引擎、模型、耗时、规则命中、报告编号全部可追溯 |
| **华为云（实际部署）** | CodeArts Agent + ECS + RDS PostgreSQL(pgvector) + DCS Redis；CCE / OBS / MaaS 可选 |

### 技术深度

- **证据溯源（grounding）**：每项风险计算 `grounding_score`，模型给出的 `evidence_quote` 必须能在合同原文中定位；低 grounding 会降低置信度并在 UI 标记“证据待核验”。
- **BM25 条款检索**：合同问答不再用简单关键词计数，改为条款级 BM25 + 法律同义词扩展；引用带 `relevance`、`verified`、`grounding_score`。
- **条款级语义 diff**：版本对比先按同名条款对齐，再按文本相似度匹配，输出新增 / 删除 / 修改条款，而不是只比较规则 ID。
- **Playbook 编译器**：责任上限倍数、付款账期、对等解除、背景 IP、首选管辖地、合同类型阈值、自定义正则规则都会进入分析；抑制 / 降级 / 新增的风险项写入 `meta.playbook_adjustments`，可审计。
- **异步审查 + SSE**：上传后立即返回 `job_id`，后台线程执行审查；前端通过 SSE 接收真实的 `segmenting / rules / llm / saving / completed` 阶段，断线自动回退轮询，不阻塞其他用户。
- **跨合同先例检索**：条款向量索引 + 余弦相似度；本地用确定性哈希向量 + SQLite JSON，生产用 pgvector `vector(dim)` 与 `<=>` 近邻查询；回答“我们以前签过类似条款吗、当时风险如何”。
- **评估看板**：`/app/evaluation` 实时运行 22 条合成回归集，展示 precision / recall / F1 / grounding、Wilson 95% 置信区间、分规则 TP/FP/FN、失败归因；看板明确标注“不是真实合同准确率”。
- **英文合同支持**：自动检测中英文，英文走 `rules_en.json` 的 22 条规则、英文条款切分、英文风险说明 / 报告 / 问答；前端显示 `EN` 标识。
- **中英双语 UI**：`I18nProvider` + 字典 + 顶栏切换，覆盖 Landing、工作台、合同列表、合同审阅、上传、Rules、Playbook、Precedents、Evaluation；Report 少量文案仍在迁移。
- **安全默认**：JWT 短时 + `typ/iss/jti` 校验、登录失败限流、上传限流、文件魔数校验、安全响应头、生产默认密钥拒绝启动、合同删除（含向量与原文件）。
- **真实回标导入**：`POST /api/evaluation/import` 支持 JSON/CSV，写入 `evaluation/gold.local.json`；评估看板与 CLI 共用同一套指标、置信区间和失败归因。
- **持久任务队列**：`analysis_jobs` 表 + 后台 worker，支持重启恢复、3 次重试/退避、失败队列，不再依赖进程内 BackgroundTasks。
- **规则 DSL**：自定义规则支持 `all / any / not / regex / absent / threshold` 组合，已接入 Playbook 编译器并有单测。
- **可观测性**：请求 ID、结构化访问日志、Prometheus `/api/metrics`。
- **Alembic + CI**：`backend/migrations/` 初始迁移，GitHub Actions 跑迁移、pytest、评估和前端构建。
- **本机可运行依赖**：E 盘已安装便携版 PostgreSQL 18 + pgvector 1.0 + Redis 5；`scripts/start-local-services.ps1` 一键启动，后端 `.env` 已切到 `postgresql+psycopg` + `redis`。
- **CodeArts 证据**：`scripts/codearts-evidence.ps1` 在 CodeArts IDE 终端跑通 28 passed + 前端构建，截图见 `assets/screenshots/21-codearts-agent.png`。
- **ARQ 已验证**：`QUEUE_BACKEND=arq` + `python -m arq app.worker.WorkerSettings` 可跑 Redis 队列；默认仍用 `QUEUE_BACKEND=db` 的单实例队列。
- **规则评估集**：`backend/evaluation/` 提供 22 条人工标注样本，自动计算 precision / recall / F1 / grounding coverage；报告见 [docs/10-技术评估.md](docs/10-技术评估.md)。

### 设计语言

法律文书 / 编辑部风：墨黑 `#111315`、骨白 `#F4F1EA`、朱砂 `#C53B2C`，以印章 Logo、hairline 分隔线、文档正文 + 右侧批注呈现审查工作台，而不是通用的圆角卡片后台。

### 风险审查工作台

![风险审查工作台](assets/screenshots/05-detail-risks.png)

### 版本对比：20 项风险 → 1 项

![版本对比](assets/screenshots/08-detail-compare.png)

### 先例库：跨合同条款检索

![先例库](assets/screenshots/13-precedents.png)

### 评估看板：规则回归指标

![评估看板](assets/screenshots/14-evaluation.png)

### 英文合同：独立英文规则包

![英文合同](assets/screenshots/15-english-contract.png)

### 中英双语界面

![英文工作台](assets/screenshots/16-dashboard-en.png)

![英文 Landing](assets/screenshots/20-landing-en.png)

---

## 5 分钟演示路线

> 演示账号：`demo@contractguard.cn` / `Demo@2026`（进入工作台会自动登录）

1. **首页（30 秒）**：讲清楚“中小企业没有法务、合同风险在签字后爆发”的问题，展示一份 35 分的极高风险合同。
2. **概览（30 秒）**：5 份合同、平均风险分、高风险合同、预计节省工时；展示风险趋势与高频风险类型。
3. **打开「恒泰 SaaS 服务采购合同」（2 分钟）**：
   - 35/100，极高风险，20 项风险，其中 3 项极高、8 项高。
   - 点开「责任范围无上限 / 无限连带责任」：原文依据、修订文本、谈判话术、让步底线。
   - 切到「原文对照」：高风险条款左侧色条标记。
   - 切到「合同问答」：问“如果对方坚持无限责任，我的底线是什么？”，展示引用条款。
4. **版本对比（1 分钟）**：
   - 打开「恒泰 SaaS 合同（修订版）」→ 版本对比。
   - 96/100，低风险；已解决 19 项、仍存在 1 项、新引入 0 项。
5. **报告与策略（1 分钟）**：
   - 导出报告 → 打印 / PDF。
   - 打开「审查策略」：调整风险偏好、责任上限、付款账期，说明可配置性。
6. **收尾（30 秒）**：华为云架构、CodeArts Skills、开源与合规。

完整逐字稿见 [docs/04-演示脚本.md](docs/04-演示脚本.md)。

---

## 技术架构

```mermaid
flowchart LR
  U[浏览器<br/>React 18 + Vite] --> N[Nginx / 静态资源]
  N --> A[FastAPI<br/>审查编排 / 鉴权 / 报告]
  A --> R[规则引擎<br/>22 条规则 / 17 类]
  A --> L[LLM Adapter<br/>Mock / MaaS]
  L --> M[华为云 MaaS<br/>OpenAI 兼容接口]
  A --> P[(华为云 RDS<br/>PostgreSQL)]
  A --> C[(华为云 Redis<br/>缓存 / 限流)]
  A --> O[(华为云 OBS<br/>合同文件)]
  A --> Q[报告 / 问答 / 版本对比]
  D[华为云 CCE] --- N
  D --- A
  K[CodeArts<br/>Agent + Skills] -.开发 / 部署.-> D
```

### 审查流水线

```text
上传 PDF/DOCX/TXT
  → 文本解析与清洗
  → 条款切分（第X条 / 一、/ 编号）
  → 规则引擎扫描（存在型 + 缺失型）
  → 风险评分与等级校正
  → 大模型语义复核（结构化 JSON，失败回退）
  → 落库：Clause / Finding / AnalysisRun / AuditLog
  → 返回风险报告 + 问答 + 版本对比
```

### 评分设计

- 规则严重度权重：极高 16、高 10、中 5、低 2。
- 使用饱和曲线，避免风险项多时直接归零。
- 用最高严重度校正等级：
  - 2 项及以上极高 → 极高风险（15–39）
  - 1 项极高或 3 项高 → 高风险（40–59）
  - 存在高或 3 项中 → 中风险（60–79）
  - 其余 → 低风险（80–98）
- 审查策略可整体放大 / 缩小扣分（保守 ×1.18、进取 ×0.85）。

---

## 快速开始

### 方式一：Windows 一键演示（推荐）

```powershell
# 在项目根目录
.\scripts\start-demo.ps1
```

脚本会：

1. 检查 `backend/.venv`，不存在则创建并安装依赖；
2. 构建前端到 `frontend/dist`；
3. 启动后端 `http://127.0.0.1:8000`；
4. 打开浏览器。

### 方式二：手动启动（Windows / macOS / Linux）

```bash
# 1. 后端
cd backend
python -m venv .venv
# Windows
.venv\Scripts\pip install -r requirements.txt
# macOS / Linux
# source .venv/bin/activate && pip install -r requirements.txt

# 2. 前端构建（必须先构建，后端启动时会挂载 dist）
cd ../frontend
npm install
npm run build

# 3. 启动后端（在 backend 目录）
cd ../backend
# Windows
.venv\Scripts\python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
# macOS / Linux
# .venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

打开 `http://127.0.0.1:8000`。

> 前端开发模式：`cd frontend && npm run dev`，访问 `http://127.0.0.1:5173`，Vite 会把 `/api` 代理到 8000。

### 方式三：Docker Compose（PostgreSQL + Redis）

```bash
docker compose up --build
# 打开 http://localhost:8080
```

Compose 使用 PostgreSQL 16 与 Redis 7，更接近生产环境。首次启动会自动建表并写入 5 份示例合同。

### 演示数据

| # | 合同 | 评分 | 说明 |
| --- | --- | --- | --- |
| 1 | 恒泰商业集团 SaaS 服务采购合同 | 35 / 极高 | 对方版本，20 项风险，适合演示“发现问题” |
| 2 | 云帆医疗智慧随访系统开发合同 | 59 / 高 | 开发合同，4 项风险，适合演示“中等风险” |
| 3 | 前海智造双向保密协议 | 59 / 高 | NDA，4 项风险 |
| 4 | Mutual NDA (English) | 39 / 极高 | 英文合同，6 项风险，适合演示英文规则包与英文报告 |
| 5 | 恒泰 SaaS 合同（修订版） | 96 / 低 | 我方修订，1 项风险，适合演示“版本对比” |

### 接入华为云 MaaS

```bash
cd backend
cp .env.example .env
```

编辑 `.env`：

```dotenv
LLM_PROVIDER=maas
LLM_BASE_URL=https://<你的 MaaS OpenAI 兼容 Endpoint>/v1
LLM_API_KEY=<你的 API Key>
LLM_MODEL=deepseek-v3
```

重启后端，`/api/health` 的 `llm_provider` 会显示 `maas`。如果 MaaS 超时或返回异常，系统会自动回退到 Mock，并在 `provider` 字段标记 `maas-fallback`。

---

## 华为云部署与 CodeArts

> **当前事实**：已在 `cn-north-4` 完成 ECS + RDS PostgreSQL(pgvector) + DCS Redis 云上部署，`/api/health` 返回 `postgresql+psycopg` + `redis`，5 份示例合同正常；没有使用 CCE / OBS / MaaS。部署记录见 [docs/17-RDS-DCS部署记录.md](docs/17-RDS-DCS部署记录.md)。

| 文档 / 资产 | 内容 |
| --- | --- |
| [docs/03-部署指南.md](docs/03-部署指南.md) | 本地、Docker、华为云 RDS / Redis / OBS / CCE / ELB 完整步骤 |
| [deploy/k8s/contractguard.yaml](deploy/k8s/contractguard.yaml) | CCE Deployment / Service / Ingress / HPA |
| [deploy/codearts/pipeline.yaml](deploy/codearts/pipeline.yaml) | CodeArts Pipeline 示例 |
| [codearts/agent.md](codearts/agent.md) | CodeArts 智能体系统提示词 |
| [codearts/skills/](codearts/skills/) | 开发、RDS/Redis 开通、CCE / ECS 部署 Skills |
| [codearts/tasks.md](codearts/tasks.md) | 8 个可执行 Agent 任务（体检/评估/安全/部署审查） |
| [docs/13-CodeArts使用记录.md](docs/13-CodeArts使用记录.md) | 使用记录、截图、录屏脚本、答辩口径 |
| [deploy/ecs/](deploy/ecs/) | 不用 CCE/OBS 的最小云上部署：ECS + RDS + DCS |
| [deploy/ecs-all-in-one/](deploy/ecs-all-in-one/) | 只买一台 ECS，Docker Compose 跑全栈（历史方案） |
| [deploy/cloud-rds-dcs/](deploy/cloud-rds-dcs/) | RDS PostgreSQL + DCS Redis 的 Terraform |
| [docs/17-RDS-DCS部署记录.md](docs/17-RDS-DCS部署记录.md) | 本次 RDS/DCS 实际部署与验收记录 |
| [docs/18-如何证明RDS-DCS.md](docs/18-如何证明RDS-DCS.md) | 容器、私网 IP、控制台、Terraform 四层证据 |
| [deploy/auto-deploy/](deploy/auto-deploy/) | CodeArts auto-deploy Skill 的 plan / apply / 清理 |
| [docs/15-云上录屏检查.md](docs/15-云上录屏检查.md) | 云上录屏检查与 90 秒路演脚本 |
| [docs/16-90秒旁白稿.md](docs/16-90秒旁白稿.md) | 可直接照念的 90 秒 / 30 秒旁白 |
| [docs/08-CodeArts使用说明.md](docs/08-CodeArts使用说明.md) | 如何在 CodeArts 中复现开发与部署流程 |
| [docs/09-参赛提交清单.md](docs/09-参赛提交清单.md) | 提交前逐项检查：仓库、云资源、CodeArts、视频、答辩 |
| [契约盾-华为ICT大赛-路演.pptx](契约盾-华为ICT大赛-路演.pptx) | 14 页总决赛路演 PPT（含演讲备注） |
| [契约盾-华为ICT大赛-路演.pdf](契约盾-华为ICT大赛-路演.pdf) | 路演 PPT 的 PDF 备份，便于现场打开 |

### 华为云产品映射

| 产品 | 在本项目中的用途 |
| --- | --- |
| **MaaS** | 合同语义复核、风险解释、修订建议、谈判话术、合同问答 |
| **RDS PostgreSQL** | 用户、合同、条款、风险项、审查记录、审计日志 |
| **Redis (DCS)** | 仪表盘缓存、问答限流；本地自动降级为进程内缓存 |
| **OBS** | 合同原文件存储（`STORAGE_BACKEND=obs`） |
| **CCE** | 前后端容器编排、滚动发布、HPA |
| **SWR** | 镜像仓库 |
| **ELB Ingress** | HTTPS 入口与域名 |
| **CodeArts** | 代码智能体、Repo、Build、Deploy、Pipeline |

---

## 大赛要求映射

| 大赛要求 | 本作品如何满足 | 证据 |
| --- | --- | --- |
| 基于华为云产品打造 AI 创新应用 | MaaS + RDS + Redis + OBS + CCE 全栈使用 | `deploy/`、`docs/02-技术架构.md` |
| 使用华为云码道 CodeArts 代码智能体（必选） | 提供 Agent 指令、3 个可执行 Skills、开发提示词与复现步骤 | `codearts/`、`docs/08-CodeArts使用说明.md` |
| 基于已有智能体和 Skills 快速开通 RDS / Redis | `rds-redis-provision` Skill：安全组、实例、账号、连接串、验证 | `codearts/skills/rds-redis-provision/SKILL.md` |
| 基于 Skills 在华为云快速部署 | `deploy-to-cce` Skill：构建、推送 SWR、kubectl、探针、回滚 | `codearts/skills/deploy-to-cce/SKILL.md` |
| 云上部署，可视化 Demo 展示核心功能与交互 | React 工作台 + 5 份示例合同 + 完整截图 | `assets/screenshots/` |
| 体现需求理解、代码生成、项目构建、问题修复、部署上线 | 开发记录模板、测试、构建、部署检查清单 | `docs/08-CodeArts使用说明.md` |
| 开源至 Gitee / GitHub | Apache-2.0、CONTRIBUTING、SECURITY、演示脚本 | `LICENSE`、`CONTRIBUTING.md` |
| 项目源码、依赖环境、部署指导、使用文档、许可证、Demo 截图/视频 | 全部具备；视频脚本见演示文档 | `README.md`、`docs/` |

> **诚实说明**：本仓库的 Agent 指令与 Skills 按 CodeArts 工作流组织，开发过程同时使用了 AI 编码助手。参赛队提交前应在自己的华为云 CodeArts 环境中完整跑通一次「需求 → 代码 → 测试 → 部署」，并保留截图 / 录屏与 `docs/08` 中的记录表，作为“必选工具”使用证据。

---

## 项目结构

```text
ContractGuard/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI 入口、静态资源、健康检查
│   │   ├── config.py               # 环境变量
│   │   ├── models.py               # SQLAlchemy 模型
│   │   ├── schemas.py              # Pydantic 契约
│   │   ├── auth.py                 # JWT / PBKDF2
│   │   ├── seed.py                 # 演示数据
│   │   ├── routers/                # auth / contracts / dashboard / rules / playbook
│   │   └── services/
│   │       ├── parser.py           # PDF / DOCX / TXT 解析
│   │       ├── segmenter.py        # 条款切分、合同类型识别
│   │       ├── rules.py            # 规则加载、扫描、评分
│   │       ├── llm.py              # Mock / MaaS 适配
│   │       ├── analyzer.py         # 审查编排、报告生成
│   │       ├── cache.py            # Redis / 内存缓存与限流
│   │       └── storage.py          # 本地 / OBS 存储
│   ├── data/
│   │   ├── rules.json              # 22 条风险规则
│   │   └── samples/                # 5 份虚构示例合同
│   └── tests/                      # pytest
├── frontend/
│   ├── src/
│   │   ├── pages/                  # 落地页、概览、合同、详情、规则、策略、报告
│   │   ├── components/             # AppShell、RiskGauge、UploadDialog 等
│   │   └── lib/                    # API、类型、格式化
│   └── scripts/screenshot.mjs      # Playwright 截图
├── codearts/                       # Agent 指令 + 3 个 Skills
├── deploy/                         # K8s、CodeArts Pipeline
├── docs/                           # 产品 / 架构 / 部署 / 演示 / 商业 / 答辩
├── assets/screenshots/             # 24 张截图（含云上 Demo、RDS/DCS 健康检查、CodeArts Agent、双语界面）
├── docker-compose.yml
└── README.md
```

---

## 测试与质量

```bash
cd backend
.venv/Scripts/python -m pytest -q
# 28 passed

cd frontend
npm run build
# tsc --noEmit + vite build
```

已验证：

- 登录、鉴权、用户数据隔离
- 5 份示例合同自动审查与种子数据
- 合同上传（multipart）、PDF/DOCX/TXT 解析
- 风险列表、原文对照、条款定位
- 合同问答、引用条款
- 版本对比（评分 +61，19 项已解决）
- 报告 Markdown 下载 / 打印
- 审查策略读写
- 前端 1440px / 390px 截图无控制台错误

---

## 开源协议

本项目使用 [Apache License 2.0](LICENSE)。

示例合同、公司名称、人物与数据均为虚构，仅用于产品演示，不构成任何真实交易或法律意见。

---

## 团队

- 参赛团队：**契约盾团队**
- 赛道：第十一届华为 ICT 大赛 · 基于华为云产品打造 AI 创新应用
- 联系方式：见仓库主页 / 提交材料

## 致谢

感谢华为云 CodeArts、MaaS、RDS、Redis、OBS、CCE 提供的开发与部署能力；感谢所有在产品设计、合同样本和答辩准备中提供帮助的同学与老师。

---

> **免责声明**：契约盾输出为基于合同文本的 AI 风险提示，不构成正式法律意见。重大交易请由执业律师结合交易背景复核。






