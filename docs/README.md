# 文档索引

| 文档 | 内容 | 适合谁 |
| --- | --- | --- |
| [01-产品方案](01-产品方案.md) | 背景、用户、场景、功能、规则、评分、差异化、路线图 | 产品 / 答辩 |
| [02-技术架构](02-技术架构.md) | 总体架构、数据模型、审查流水线、API、华为云映射、安全 | 技术 / 评委 |
| [03-部署指南](03-部署指南.md) | 本地、Docker、RDS、Redis、OBS、CCE、MaaS、验收、回滚 | 开发 / 运维 |
| [04-演示脚本](04-演示脚本.md) | 90 秒电梯陈述、5 分钟逐字稿、3 分钟版、视频分镜 | 路演 / 答辩 |
| [05-商业计划](05-商业计划.md) | 市场、定价、获客、单位经济、竞争、里程碑 | 商业 / 评委 |
| [06-答辩要点](06-答辩要点.md) | 25 个评委问题与回答、金句、现场注意事项 | 答辩 |
| [07-开源与合规](07-开源与合规.md) | 协议、开源清单、安全检查、数据合规 | 提交 / 合规 |
| [08-CodeArts使用说明](08-CodeArts使用说明.md) | Agent、Skills、提示词、RDS/Redis、CCE、证据清单 | 参赛队 |
| [09-参赛提交清单](09-参赛提交清单.md) | 仓库、材料、华为云、CodeArts、视频、答辩检查清单 | 参赛队 |
| [10-技术评估](10-技术评估.md) | 规则评估集、precision / recall / F1、grounding 指标 | 技术 / 评委 |
| [11-进阶实验手册](11-进阶实验手册.md) | pgvector、CUAD、规则 DSL、Redis + ARQ 的动手步骤 | 技术 / 答辩 |
| [12-华为云部署操作单](12-华为云部署操作单.md) | RDS / DCS / OBS / SWR / CCE / MaaS / CodeArts 操作清单 | 参赛队 |
| [13-CodeArts使用记录](13-CodeArts使用记录.md) | Agent 任务、截图、录屏脚本、答辩口径 | 参赛队 |
| [ECS 最小部署](../deploy/ecs/README.md) | RDS + DCS + 一台 ECS，不依赖 CCE/OBS | 参赛队 |
| [14-自费最小资源采购单](14-自费最小资源采购单.md) | 自己付费时买什么、怎么省、怎么清理 | 参赛队 |
| [15-云上录屏检查](15-云上录屏检查.md) | 录屏时长、内容覆盖、问题与 90 秒路演脚本 | 参赛队 |
| [16-90秒旁白稿](16-90秒旁白稿.md) | 可直接照念的 90 秒 / 30 秒旁白与录制建议 | 参赛队 |
| [17-RDS-DCS部署记录](17-RDS-DCS部署记录.md) | 本次 RDS PostgreSQL + DCS Redis 实际部署与验收 | 参赛队 |
| [18-如何证明RDS-DCS](18-如何证明RDS-DCS.md) | 容器、私网 IP、控制台、Terraform 四层证据 | 参赛队 |
| [ECS 单机云上部署](../deploy/ecs-all-in-one/README.md) | 只买一台 ECS，Docker Compose 跑全栈（非 RDS/DCS） | 参赛队 |
| [auto-deploy 实操单](../deploy/auto-deploy/README.md) | CodeArts auto-deploy Skill 的 plan / apply / 清理 | 参赛队 |

## 建议阅读顺序

- **评委 / 观众**：README → 01 → 04
- **技术评委**：README → 02 → 03 → 08
- **参赛队**：README → 08 → 03 → 04 → 06
- **商业评委**：01 → 05 → 06

## 截图与素材

`assets/screenshots/` 包含 20 张产品截图：

1. `01-landing.png` 首页
2. `02-landing-full.png` 首页全页
3. `03-dashboard.png` 概览
4. `04-contracts.png` 合同列表
5. `05-detail-risks.png` 风险审查工作台
6. `06-detail-negotiation.png` 谈判建议
7. `07-detail-chat.png` 合同问答（含条款引用）
8. `08-detail-compare.png` 版本对比
9. `09-rules.png` 规则库
10. `10-playbook.png` 审查策略
11. `11-report.png` 报告
12. `12-mobile-landing.png` 移动端首页
13. `13-precedents.png` 先例库 / 跨合同条款检索
14. `14-evaluation.png` 评估看板 / 规则回归指标
15. `15-english-contract.png` 英文合同审阅 / English rule pack
16. `16-dashboard-en.png` 英文界面 / Review desk
17. `17-detail-en.png` 英文界面 / Contract review
18. `18-rules-en.png` 英文界面 / Risk rules
19. `19-playbook-en.png` 英文界面 / Review playbook
20. `20-landing-en.png` 英文界面 / Landing
21. `21-codearts-agent.png` CodeArts Agent 运行测试与构建
26. `26-cloud-landing.png` 华为云 ECS 上的 Landing
27. `27-cloud-dashboard.png` 华为云 ECS 上的工作台
28. `28-rds-dcs-health.png` RDS + DCS 云上健康检查
29. `29-rds-dcs-evidence.png` RDS/DCS/ECS 的 OpenAPI 核验页
30. `rds-dcs/29-rds-console.png` RDS 控制台实例列表
31. `rds-dcs/30-dcs-console.png` DCS 控制台连接信息
32. `rds-dcs/31-ecs-console.png` ECS 控制台实例列表

`12-mobile-landing.png` 为移动端首页。
