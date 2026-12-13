# 产品截图

由 `frontend/scripts/screenshot.mjs` 使用 Playwright + 本机 Chrome 生成。

| 文件 | 页面 |
| --- | --- |
| 01-landing.png | 首页首屏 |
| 02-landing-full.png | 首页全页 |
| 03-dashboard.png | 概览 |
| 04-contracts.png | 合同列表 |
| 05-detail-risks.png | 风险审查工作台 |
| 06-detail-negotiation.png | 谈判建议 |
| 07-detail-chat.png | 合同问答（含条款引用） |
| 08-detail-compare.png | 版本对比 |
| 09-rules.png | 风险规则库 |
| 10-playbook.png | 审查策略 |
| 11-report.png | 报告页 |
| 12-mobile-landing.png | 移动端首页 |
| 13-precedents.png | 先例库 / 跨合同条款检索 |
| 14-evaluation.png | 评估看板 / 规则回归指标 |
| 15-english-contract.png | 英文合同审阅 / English rule pack |
| 16-dashboard-en.png | 英文界面 / Review desk |
| 17-detail-en.png | 英文界面 / Contract review |
| 18-rules-en.png | 英文界面 / Risk rules |
| 19-playbook-en.png | 英文界面 / Review playbook |
| 20-landing-en.png | 英文界面 / Landing |
| 21-codearts-agent.png | CodeArts Agent 运行测试与构建 |
| 26-cloud-landing.png | 华为云 ECS 上的 Landing |
| 27-cloud-dashboard.png | 华为云 ECS 上的工作台 |
| 28-rds-dcs-health.png | RDS + DCS 云上健康检查 |
| 29-rds-dcs-evidence.png | RDS/DCS/ECS 的 OpenAPI 核验页（非控制台 UI） |
| rds-dcs/29-rds-console.png | RDS 控制台实例列表 |
| rds-dcs/30-dcs-console.png | DCS 控制台实例详情 / 连接信息 |
| rds-dcs/31-ecs-console.png | ECS 控制台实例列表 |

生成命令：

```bash
cd frontend
node scripts/screenshot.mjs
```
