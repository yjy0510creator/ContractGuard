# CodeArts Agent 提示词

把下面内容粘到 CodeArts Agent：

```text
使用 auto-deploy Skill 部署 E:\HuaweiICT2026\ContractGuard 到华为云。

约束：
- 区域 cn-north-4
- 一台 ECS：s6.large.2（2C4G），Ubuntu 22.04，40GB SSD
- EIP：5 Mbps，按流量
- 应用端口：8080
- 使用项目根目录的 docker-compose.yml
- 不创建 RDS / DCS / CCE / OBS
- 先只跑 plan，不要创建资源

命令参考：
python E:\HuaweiICT2026\auto-deploy-main-scripts\scripts\auto_deploy.py `
  --repo E:\HuaweiICT2026\ContractGuard `
  --workdir E:\HuaweiICT2026\.auto-deploy-contractguard `
  --app-name contractguard `
  --region cn-north-4 `
  --flavor-tier small `
  --bandwidth 5 `
  --disk-size 40 `
  --app-port 8080 `
  --network-mode create `
  --resume-from plan `
  --plan-only `
  --skip-preflight `
  --ssh-cidr 42.88.13.65/32

执行前确认：
- Terraform 可用
- Git Bash 可用
- .auto-deploy-contractguard/analysis.json 的 health_endpoint 是 /api/health
- 不把 AK/SK 打印到日志

plan 成功后：
- 报告 ECS 规格、EIP 带宽、磁盘、端口、费用风险
- 停下来等我确认，不要自动 apply
```

## 正式部署时再补

```text
确认开始创建。
环境变量：
SECRET_KEY=<32位随机值>
POSTGRES_PASSWORD=<数据库强密码>
```

然后把 `--plan-only` 去掉，加：

```text
--env "SECRET_KEY=..."
--env "POSTGRES_PASSWORD=..."
--yes
```

## 重要

- 先 `plan-only`，确认后再 apply。
- 不要把 RDS/DCS 写进这次部署的结果。
- 如果权限 403，停下来，不要重试创建。
