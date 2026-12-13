# CodeArts Agent 任务清单

每次只做一个任务，完成后截图/录屏，记录到 `docs/13-CodeArts使用记录.md`。

## 任务 1：项目体检（已完成）

```text
读取 AGENTS.md 和 codearts/agent.md。
不要修改源码。
运行 scripts/codearts-evidence.ps1，报告 28 passed / 构建结果。
```

证据：

- `assets/screenshots/21-codearts-agent.png`
- 终端输出 `RESULT: PASS`

## 任务 2：规则评估解释

```text
读取 backend/evaluation/report.json。
运行 backend/evaluation/run_eval.py。
用 5 条以内说明：哪些规则有样本、哪些没有、当前指标不能代表什么。
不要修改文件。
```

证据：终端输出 + Agent 总结截图。

## 任务 3：安全自查

```text
检查仓库中是否提交了 .env、AK/SK、密码、真实合同、CUAD 数据。
检查 .gitignore 是否覆盖 .env、*.db、docs/evidence。
只报告，不修改。
```

证据：Agent 报告截图；如果有问题再修复。

## 任务 4：部署配置审查

```text
读取 deploy/k8s/contractguard.yaml 和 docs/12-华为云部署操作单.md。
列出：
1. 仍为 CHANGE_ME 的字段
2. 缺少的 Secret / ConfigMap
3. migration Job、worker、backend 的启动顺序风险
不要执行 kubectl。
```

证据：问题清单；修复后再次让 Agent 复查。

## 任务 5：开源合规检查

```text
检查 LICENSE、requirements.txt、frontend/package.json、assets 中的第三方素材。
列出许可证不兼容或缺少署名的项。
不要修改文件。
```

证据：Agent 报告 + `docs/07-开源与合规.md` 更新记录。

## 任务 6：RDS/Redis 开通（需要权限）

```text
使用 contractguard-rds-redis Skill。
区域 cn-east-3，VPC/子网由我提供。
只输出创建步骤和需要我确认的规格，不要直接创建。
```

证据：Skill 调用截图 + 资源规格确认。

## 任务 7：ECS 部署（需要 ECS）

```text
使用 contractguard-deploy-ecs Skill。
目标：ECS + Docker Compose，连接已有 RDS/DCS。
先给步骤和需要的环境变量，不要执行 SSH。
```

证据：部署步骤 + 云上 `/api/health` 截图。

## 任务 8：答辩材料一致性

```text
对照 README、PPT 文案和实际代码。
列出“PPT 写了但代码/账号里没有”的声明。
不要修改文件。
```

证据：问题清单；修复后重新生成 PPT/PDF。

## 原则

- 一次只做一个小任务。
- 不让 Agent 直接改 20 个文件。
- 不让 Agent 接触 AK/SK。
- 每个任务都留一个截图或日志。
- 失败就贴完整错误，不要只说“失败了”。
