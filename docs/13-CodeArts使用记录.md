# CodeArts 使用记录

用于答辩/提交时证明“真的用了 CodeArts”，而不是只写了一个 Skill 文件。

## 当前记录

| 日期 | 任务 | Agent / 命令 | 结果 | 证据 |
|---|---|---|---|---|
| 2026-12-13 | 项目体检 | `scripts/codearts-evidence.ps1` | 28 passed + 前端构建通过 | `assets/screenshots/21-codearts-agent.png` |
| 待补 | RDS / Redis 开通 | `contractguard-rds-redis` Skill | 待华为云权限 | 资源截图 + 连接验证 |
| 待补 | ECS / CCE 部署 | `contractguard-deploy-ecs` 或 `deploy-to-cce` | 待云资源 | `/api/health` + 浏览器录屏 |

## 建议补的 4 个任务

按 [`codearts/tasks.md`](../codearts/tasks.md) 依次执行：

1. **规则评估解释**：运行 `run_eval.py`，让 Agent 解释指标边界。
2. **安全自查**：检查 `.env`、AK/SK、真实合同、CUAD 数据是否入库。
3. **部署配置审查**：检查 `contractguard.yaml` 的 `CHANGE_ME`、Secret、启动顺序。
4. **材料一致性**：让 Agent 找“PPT 写了但代码没有”的声明。

每做完一个，截一张图，补一行记录。

## 截图命名

```text
assets/screenshots/22-codearts-eval.png
assets/screenshots/23-codearts-security.png
assets/screenshots/24-codearts-deploy-review.png
assets/screenshots/25-codearts-ppt-audit.png
```

## 录屏脚本（30–45 秒）

```text
1. 打开 CodeArts，显示项目 ContractGuard
2. 打开 AGENTS.md
3. 终端运行 codearts-evidence.ps1
4. 镜头停 3 秒：28 passed / RESULT: PASS
5. 右侧 Agent 总结
6. 切到浏览器，打开本地 8000 端口
```

## 答辩口径

> 我们用 CodeArts 代码智能体做项目上下文约束、测试执行和构建验证；
> 用 `AGENTS.md` 固化测试命令和完成定义；
> 用 `codearts-evidence.ps1` 一键留证，避免“只说不跑”。
> 云上部分按赛题要求使用 Skills 开通 RDS/Redis 并部署，不能上的资源不写进材料。

## 不要做

- 不要让 Agent 直接改 20 个文件再截图。
- 不要把 AK/SK、数据库密码放进对话。
- 不要用一张“Agent 聊天”截图代替测试结果。
- 不要把本地截图说成云上截图。
