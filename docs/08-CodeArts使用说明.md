# 契约盾 · CodeArts 使用说明

> 目的：满足赛题对「华为云码道 CodeArts 代码智能体（必选）」与「基于 Skills 快速开通 RDS / Redis、快速部署」的要求，并留下可复现、可核查的过程证据。
>
> 说明：本仓库提供 Agent 指令、3 个 Skills、提示词与流水线模板；CodeArts 的具体菜单、Skill 导入格式可能随版本变化，以你所用控制台为准。提交前请在本队华为云环境中完整跑通一次，并保留截图 / 录屏。

## 1. 前置条件

- 华为云账号已完成实名认证
- 已开通 CodeArts（Repo / Build / Deploy / Pipeline 任一组合）
- 已创建 CCE 集群、SWR 组织、RDS、DCS Redis、OBS 桶
- 已开通 MaaS 并获取 API Key
- 本地或云端有 Docker、kubectl

## 2. 创建项目并导入代码

1. 在 CodeArts 创建项目 `contractguard`。
2. 将本仓库推送到 CodeArts Repo（或从 Gitee / GitHub 导入）。
3. 确认默认分支 `main`，仓库根目录能看到 `README.md`、`backend/`、`frontend/`。

```bash
git init
git add .
git commit -m "feat: initial contractguard"
git remote add origin <your-codearts-repo-url>
git push -u origin main
```

## 3. 配置代码智能体

1. 打开 CodeArts 代码智能体 / 智能开发助手。
2. 找到「项目指令 / Agent Instructions / 自定义规则」入口。
3. 将 [`codearts/agent.md`](../codearts/agent.md) 的内容完整粘贴进去。
4. 保存后，用下面这句话测试智能体是否理解项目：

```text
请阅读 README.md、docs/02-技术架构.md 和 backend/data/rules.json，
用 5 句话说明契约盾的审查流程、规则引擎与 MaaS 的边界，以及修改规则时要做哪些回归。
```

期望回答包含：解析 → 切分 → 规则 → 模型 → 落库 → 报告；规则负责确定性，模型负责解释；修改规则要跑 pytest 和示例合同回归。

## 4. 导入 Skills

本仓库提供 3 个 Skill，均为 Markdown + YAML frontmatter，便于导入或直接作为提示词使用：

| Skill | 路径 | 用途 |
| --- | --- | --- |
| 开发 | `codearts/skills/contractguard-dev/SKILL.md` | 需求拆解、代码生成、测试、修 bug |
| 开通 RDS/Redis | `codearts/skills/rds-redis-provision/SKILL.md` | 安全组、RDS、DCS、连接串、验证 |
| 部署 CCE | `codearts/skills/deploy-to-cce/SKILL.md` | 构建镜像、推 SWR、kubectl、探针、回滚 |

### 导入方式（二选一）

- **控制台导入**：CodeArts 智能体 / Skills 管理 → 新建 Skill → 粘贴对应 `SKILL.md` 内容 → 保存。
- **提示词方式**：如果当前版本不支持 Skill 文件导入，直接把 `SKILL.md` 作为对话上下文粘贴，并说“按这个 Skill 执行”。

导入后，用下面这句话验证：

```text
请列出你当前可用的 3 个 Skill，并说明 contractguard-rds-redis 的输入、步骤和输出。
```

## 5. 开发过程：可直接复制的提示词

### 5.1 需求理解

```text
你是契约盾项目的全栈工程智能体。请先不要写代码：
1) 阅读 README.md、docs/02-技术架构.md、backend/data/rules.json；
2) 用 6 条说明当前审查流水线；
3) 指出如果要新增“数据出境限制”规则，需要改哪些文件、加什么测试；
4) 给出验收标准。
```

### 5.2 新增规则

```text
请在 backend/data/rules.json 新增一条规则 R-023：
- 场景：跨境合同中将客户数据传输至境外
- 严重度：high
- 类别：数据合规
- 需要同时支持“存在型”与“缺失型”吗？请说明理由
- 给出建议修订、谈判话术、让步底线、法律参考
- 修改后运行 pytest，并用 4 份示例合同回归，输出风险数与评分变化
```

### 5.3 修复问题

```text
现象：合同问答在“付款条件合理吗？”时返回 500，日志显示 Clause 对象没有 raw 属性。
请：
1) 复现问题（给出 curl 或 pytest）；
2) 定位根因；
3) 用最小改动修复；
4) 补一条回归测试；
5) 说明为什么不用改前端。
```

### 5.4 前端页面

```text
请为合同详情页增加“版本对比”空状态：
- 没有可比版本时，展示引导文案和“上传修订版”按钮；
- 保持现有设计令牌（ink/paper/gold/rust/moss）；
- 移动端 390px 不溢出；
- 修改后运行 npm run build，并用 Playwright 截图。
```

### 5.5 文档

```text
请根据当前实现更新 docs/03-部署指南.md：
- 补充 OBS 私有桶配置；
- 补充 Redis 不可用时的降级说明；
- 不要写未实现的功能；
- 输出修改摘要。
```

## 6. 使用 Skill 开通 RDS / Redis

在 CodeArts 对话中：

```text
请使用 contractguard-rds-redis Skill，为 contractguard 项目开通：
- region: cn-north-4
- vpc: vpc-contractguard
- subnet: subnet-contractguard
- RDS: PostgreSQL 16, 2vCPU/4GB, 100GB
- Redis: 1GB 主备
- 输出 DATABASE_URL、REDIS_URL，并给出安全组与验证步骤。
不要输出真实密码，用 <db_password> / <redis_password> 占位。
```

期望输出：

1. RDS / DCS 购买参数表；
2. 安全组规则（5432 / 6379 仅 CCE 网段）；
3. `DATABASE_URL` / `REDIS_URL` 模板；
4. 验证命令；
5. 提醒写入 K8s Secret，不写入代码。

> 如果使用控制台手工开通，也请把“参数表 + 安全组截图 + 连接验证”作为 Skill 执行证据。

## 7. 使用 CodeArts Build / Pipeline 构建

`deploy/codearts/pipeline.yaml` 提供三阶段模板：

```text
test → build-image → deploy
```

在 CodeArts 中：

1. 新建流水线，选择代码源。
2. 添加“执行 shell”步骤，依次粘贴模板中的命令。
3. 配置环境变量：`SWR`、`ORG`、`TAG`、`REGION`。
4. 配置凭据：SWR 登录、CCE kubeconfig、MaaS Key。
5. 运行流水线，保存成功截图与日志。

本地等价命令：

```bash
cd backend && .venv/Scripts/python -m pytest -q
cd frontend && npm run build
docker build -t $SWR/$ORG/contractguard-backend:$TAG ./backend
docker build -t $SWR/$ORG/contractguard-frontend:$TAG ./frontend
```

## 8. 使用 Skill 部署 CCE

在 CodeArts 对话中：

```text
请使用 contractguard-deploy-cce Skill，把 contractguard 部署到 CCE：
- region: cn-north-4
- namespace: contractguard
- 镜像 tag: 1.0.0
- 域名: contractguard.example.com
- 使用 deploy/k8s/contractguard.yaml
部署后验证 /api/health，确认 database=postgresql、cache=redis。
```

期望输出：

1. 构建 / 推送命令；
2. `kubectl apply` 与 rollout 状态；
3. Pods / Services / Ingress 列表；
4. `/api/health` JSON；
5. 回滚命令。

## 9. 需要留下的证据（提交前检查）

- [ ] CodeArts 项目首页截图（仓库、分支、最近提交）
- [ ] Agent 指令配置截图
- [ ] 3 个 Skill 已导入 / 可调用的截图
- [ ] 一次“需求理解”对话截图
- [ ] 一次“新增规则 / 修复 bug”对话截图（含代码 diff）
- [ ] 一次 RDS / Redis Skill 执行结果（参数表、连接串脱敏、验证）
- [ ] 一次 CodeArts Build / Pipeline 成功截图
- [ ] 一次 CCE 部署成功截图（Pods Running、Ingress 地址）
- [ ] `/api/health` 返回 `database=postgresql`、`cache=redis` 的截图
- [ ] 云上 Demo 访问录屏（1–2 分钟）

将以上材料放入 `docs/assets/codearts/`（自建目录），并在本文件末尾补充索引。

## 10. 开发过程记录表（模板）

> 诚实记录“用了什么工具、做了什么、遇到什么问题、怎么解决”。不要编造工具使用记录。

| 日期 | 任务 | 使用的工具 / Skill | 关键提示词 | 产出 | 遇到的问题 | 修复方式 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-01 | 项目初始化 | CodeArts Agent / contractguard-dev | “按 README 架构搭建 FastAPI + React 骨架” | 目录、依赖、健康检查 | 依赖安装失败 | 切换镜像源 | 提交 `feat: init` |
| 2026-12-03 | 规则引擎 | contractguard-dev | “实现 22 条规则与缺失型检查” | `rules.json`、`rules.py` | 条款切分把子条款当标题 | 只在无条号时启用编号标题 | 回归通过 |
| 2026-12-05 | 前端工作台 | contractguard-dev | “按设计令牌实现详情页三栏” | 详情页、风险卡 | 时间显示差 8 小时 | 前端按 UTC 解析 | 截图 |
| 2026-12-08 | RDS / Redis | contractguard-rds-redis | “开通 PostgreSQL + Redis” | 连接串、验证 | 安全组未放行 | 加 CCE 网段规则 | 截图 |
| 2026-12-10 | 部署 | contractguard-deploy-cce | “部署到 CCE 并验证 health” | Pods、Ingress | 镜像拉取失败 | 修复 swr-secret | 截图 |

## 11. 常见问题

| 问题 | 处理 |
| --- | --- |
| Agent 不理解项目 | 确认 `agent.md` 已保存到项目指令；先让它读 README 和架构文档 |
| Skill 无法导入 | 检查 frontmatter 是否有 `name` / `description`；或直接把内容作为提示词 |
| 流水线没有 Docker | 选择带 Docker 的构建节点，或使用 `docker` 命令前先 `docker info` |
| `kubectl` 无权限 | 检查 kubeconfig、命名空间、RBAC |
| 镜像拉取失败 | 检查 `swr-secret`、区域、组织名、镜像 tag |
| MaaS 调用失败 | 检查出网、Endpoint、Key；系统会回退 Mock |
| 证据不足 | 按第 9 节清单逐项截图；截图前打码账号、密钥、真实域名 |

## 12. 与赛题要求的对应

| 赛题要求 | 本文件对应 |
| --- | --- |
| 下载并使用 CodeArts 代码智能体 | 第 2–5 节：导入、配置、开发提示词、证据 |
| 基于智能体和 Skills 快速开通 RDS / Redis | 第 6 节 + `rds-redis-provision` Skill |
| 基于 Skills 在华为云快速部署 | 第 8 节 + `deploy-to-cce` Skill |
| 云上部署 + 可视化 Demo | 第 9 节：CCE、Ingress、录屏 |
| 体现需求理解 / 代码生成 / 项目构建 / 问题修复 / 部署上线 | 第 5、7、8、10 节 |
| 开源 | 根目录 LICENSE、README、docs/07 |
