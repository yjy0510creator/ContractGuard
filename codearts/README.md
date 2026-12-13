# CodeArts 资产

本目录用于满足赛题对「华为云码道 CodeArts 代码智能体（必选）」与「Skills 快速开通 RDS / Redis、快速部署」的要求。

| 文件 | 用途 |
| --- | --- |
| `agent.md` | 粘贴到 CodeArts 项目指令 / Agent Instructions 的系统提示词 |
| `skills/contractguard-dev/SKILL.md` | 需求拆解、代码生成、测试、修 bug |
| `skills/rds-redis-provision/SKILL.md` | 开通 RDS PostgreSQL 与 Redis（DCS），输出连接串与验证步骤 |
| `skills/deploy-to-cce/SKILL.md` | 构建镜像、推送 SWR、部署 CCE、探针与回滚（可选） |
| `skills/deploy-to-ecs/SKILL.md` | 一台 ECS + Docker Compose，连接 RDS/DCS（无 CCE 时用） |
| `tasks.md` | 8 个可执行 Agent 任务与证据要求 |
| `../docs/13-CodeArts使用记录.md` | 使用记录、截图命名、录屏脚本、答辩口径 |

## 快速使用

1. 将 `agent.md` 粘贴到 CodeArts 智能体的项目指令。
2. 将 3 个 `SKILL.md` 导入 Skills 管理（或作为提示词上下文）。
3. 按 [`docs/08-CodeArts使用说明.md`](../docs/08-CodeArts使用说明.md) 执行并保留截图。
4. 把证据放到 `docs/assets/codearts/`，在 `docs/08` 末尾补充索引。

## 注意

- 不同 CodeArts 版本的 Skill 导入格式可能不同；若无法导入，直接把 `SKILL.md` 内容作为提示词。
- 不要把真实 AK/SK、数据库密码写进对话或截图。
- 提交前至少在 CodeArts 中完整跑通一次「需求 → 代码 → 测试 → 部署」。
