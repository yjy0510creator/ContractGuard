# RDS / DCS 实际部署记录

> 本文件只记录资源 ID 和验收结果，不包含密码。  
> 密钥/密码保存在项目外的本地文件中，不提交。

## 部署时间

```text
2026-12-13
区域：cn-north-4（华北-北京四）
```

## 资源

| 资源 | ID / 地址 | 说明 |
|---|---|---|
| VPC | `012ba862-531b-461b-a9fd-61cd9fd8283a` | `10.254.0.0/16` |
| 子网 | `d1f870b0-1645-478c-aeb1-5a144c25c735` | `10.254.1.0/24` |
| RDS PostgreSQL | `cc35b0e5d30c4ac0977fc0c80121d9bain03` | 私网 `10.254.1.2:5432` |
| DCS Redis | `3084ee68-0428-4dba-8a51-114aafcd4af5` | 私网 `10.254.1.49:6379` |
| ECS | `ed1152ff-19b0-470a-a81d-9485e85c7092` | 公网 `1.92.157.177`；私网 `10.254.1.137` |

## 验收

### RDS

```text
pgvector：0.8.2
数据库：postgres
状态：ACTIVE
```

已执行：

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

### DCS

```text
Redis：PING → True
状态：RUNNING
```

### 应用

```text
GET http://1.92.157.177/api/health
{"status":"ok","database":"postgresql+psycopg","cache":"redis"}
```

登录后合同数：

```text
5 份
```

健康检查截图：

```text
assets/screenshots/28-rds-dcs-health.png
```

## 部署方式

```text
ECS
  ├─ frontend（Nginx，80 / 8080）
  └─ backend（FastAPI）
        ├─ DATABASE_URL → RDS PostgreSQL 10.254.1.2:5432
        └─ REDIS_URL    → DCS Redis  10.254.1.49:6379
```

> ECS 在截图后重启/重建过一次，当前实例 ID 为 `ed1152ff-19b0-470a-a81d-9485e85c7092`，私网 `10.254.1.137`；公网 IP 仍为 `1.92.157.177`。
> RDS/DCS 未变。

没有使用 CCE / OBS / MaaS。

## 代码位置

- Terraform：`deploy/cloud-rds-dcs/main.tf`
- ECS 部署：`deploy/ecs/docker-compose.yml`
- 环境变量模板：`deploy/ecs/.env.example`

## 清理

密码在项目外：

```text
E:\HuaweiICT2026\.cloud-rds-dcs.secret
```

销毁：

```powershell
cd E:\HuaweiICT2026\ContractGuard\deploy\cloud-rds-dcs

# 从本地密钥文件读取两个密码后执行
terraform destroy -var "password=$dcs" -var "rds_password=$rds"
```

ECS 单独用 auto-deploy 的 `destroy.py` 销毁：

```powershell
$py = "E:\HuaweiICT2026\ContractGuard\backend\.venv\Scripts\python.exe"
& $py "E:\HuaweiICT2026\auto-deploy-main-scripts\scripts\destroy.py" `
  --workdir "E:\HuaweiICT2026\.auto-deploy-rds-ecs\terraform" `
  --auto-approve
```

## 注意

- 不要把 `.cloud-rds-dcs.secret`、`.rds-app.env` 提交到 Git。
- 演示结束后按“ECS → RDS/DCS”的顺序释放，避免继续计费。
- RDS/DCS 是实际资源，PPT 可以写“已使用 RDS/DCS”，但仍不能写 CCE/OBS。
