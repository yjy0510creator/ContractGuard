---
name: contractguard-rds-redis
description: 在华为云上为契约盾开通 RDS PostgreSQL 与 Redis（DCS），完成安全组、账号、数据库与连接串配置，并输出可写入 Secret 的环境变量。
---

# 华为云 RDS + Redis 开通 Skill

## 输入

| 参数 | 说明 | 示例 |
| --- | --- | --- |
| `region` | 区域 | `cn-north-4` |
| `vpc_id` / `subnet_id` | 与 CCE 集群相同的 VPC / 子网 | `vpc-xxxx` |
| `db_password` | RDS 密码，至少 8 位，含大小写与数字 | 由密码管理器生成 |
| `redis_password` | Redis 密码 | 由密码管理器生成 |
| `project` | 项目名 | `contractguard` |

## 步骤

### 1. 创建 RDS PostgreSQL

控制台：**数据库 > 云数据库 RDS > 购买实例**

- 引擎：PostgreSQL 16
- 规格：2 vCPU / 4GB 起（演示可用 1 vCPU / 2GB）
- 存储：SSD 100GB，开启自动备份
- 网络：选择 CCE 所在 VPC / 子网
- 安全组：仅放行 CCE 节点网段到 5432
- 创建数据库 `contractguard`，账号 `contractguard`

连接串：

```text
postgresql+psycopg://contractguard:<db_password>@<rds_private_ip>:5432/contractguard
```

### 2. 创建 Redis（DCS）

控制台：**数据库 > 分布式缓存服务 DCS > 购买 Redis 实例**

- 引擎：Redis 7
- 规格：1GB 主备（演示）
- 网络：同一 VPC / 子网
- 安全组：仅放行 CCE 节点网段到 6379
- 开启密码访问

连接串：

```text
redis://:<redis_password>@<dcs_private_ip>:6379/0
```

### 3. 写入 Kubernetes Secret

```bash
kubectl -n contractguard create secret generic contractguard-secrets \
  --from-literal=DATABASE_URL="postgresql+psycopg://contractguard:<db_password>@<rds_private_ip>:5432/contractguard" \
  --from-literal=REDIS_URL="redis://:<redis_password>@<dcs_private_ip>:6379/0" \
  --from-literal=SECRET_KEY="$(openssl rand -hex 32)" \
  --from-literal=LLM_API_KEY="<maas_api_key>"
```

### 4. 验证

```bash
# 在 CCE 的一个 Pod 内，或本地通过跳板机
python - <<'PY'
import os, psycopg, redis
with psycopg.connect(os.environ["DATABASE_URL"].replace("postgresql+psycopg://", "postgresql://")) as conn:
    print(conn.execute("select version()").fetchone())
r = redis.from_url(os.environ["REDIS_URL"])
print(r.ping())
PY
```

后端启动后访问 `/api/health`，`database` 应为 `postgresql`，`cache` 应为 `redis`。

## 安全要求

- 不要把密码写入代码、镜像、Git 或前端。
- RDS / Redis 不要绑定公网 IP；通过同一 VPC 的 CCE 访问。
- 生产开启 RDS 审计、DCS 备份、最小权限账号。
- 定期轮换密码，更新 Secret 后滚动重启 backend。

## 输出

- `DATABASE_URL`
- `REDIS_URL`
- 安全组规则截图 / 连接验证结果
- 写入 `docs/03-部署指南.md` 的“本次部署参数”表格
