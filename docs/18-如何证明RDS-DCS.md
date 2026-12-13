# 如何证明真的接了 RDS / DCS

不是只看 `/api/health`，要三层证据：

```text
1. 应用容器里没有 db / redis
2. 应用进程连的是 RDS 私网 IP 和 DCS 私网 IP
3. RDS / DCS 控制台能看到实例
```

## 证据一：容器只有 backend / frontend

```bash
cd /opt/auto-deploy/contractguard/current
docker compose -f deploy/ecs/docker-compose.yml ps
```

应只有：

```text
ecs-backend-1    Up (healthy)
ecs-frontend-1   Up (healthy)
```

没有 `db` / `redis` 容器。

也可以：

```bash
docker ps --format '{{.Names}}' | grep -E 'db|redis' || echo NONE
```

输出：

```text
NONE
```

截图这一条，能证明数据库不是本机容器。

## 证据二：应用进程连到 RDS/DCS

```bash
docker compose -f deploy/ecs/docker-compose.yml \
  exec -T backend python /tmp/verify_rds_dcs.py
```

实际输出：

```text
DATABASE_HOST 10.254.1.2 5432
RDS_DATABASE postgres
RDS_SERVER_IP 10.254.1.2
RDS_SERVER_VERSION 16.16
RDS_PGVECTOR 0.8.2
RDS_CONTRACTS 5
REDIS_HOST 10.254.1.49 6379
REDIS_PING True
REDIS_VERSION 7.2.4
APP_HEALTH {'status': 'ok', 'database': 'postgresql+psycopg', 'cache': 'redis'}
```

重点：

```text
RDS_SERVER_IP = 10.254.1.2   ← RDS 私网 IP
REDIS_HOST     = 10.254.1.49  ← DCS 私网 IP
RDS_CONTRACTS  = 5            ← 数据在 RDS 里
```

不是 `db` / `redis` 容器名，也不是 127.0.0.1。

## 证据三：控制台截图

### RDS

```text
数据库 → 云数据库 RDS → 实例
```

截：

- 实例名 `contractguard-rds`
- 状态 `正常`
- 内网地址 `10.254.1.2`
- 端口 `5432`
- 数据库 `postgres`

### DCS

```text
数据库 → 分布式缓存服务 DCS → 实例
```

截：

- 实例名 `contractguard-redis`
- 状态 `运行中`
- 连接地址 `10.254.1.49`
- 端口 `6379`

### ECS

```text
计算 → 弹性云服务器 ECS
```

截：

- 实例 `contractguard`
- 当前实例 ID `ed1152ff-19b0-470a-a81d-9485e85c7092`
- 公网 IP `1.92.157.177`
- 私网 IP `10.254.1.137`
- 与 RDS/DCS 同一 VPC

## 证据四：公网健康检查

浏览器打开：

```text
http://1.92.157.177:8080/api/health
```

返回：

```json
{"status":"ok","database":"postgresql+psycopg","cache":"redis"}
```

截图保存为：

```text
assets/screenshots/28-rds-dcs-health.png
```

### API 核验页

用华为云 OpenAPI 拉取 RDS / DCS / ECS 状态后生成的核验页：

```text
assets/screenshots/29-rds-dcs-evidence.png
```

注意：这是 **API 核验页**，不是华为云控制台 UI 截图。  
控制台截图仍需在 RDS / DCS 实例详情页手动截。

已保存的控制台截图：

```text
assets/screenshots/rds-dcs/29-rds-console.png
assets/screenshots/rds-dcs/30-dcs-console.png
assets/screenshots/29-rds-dcs-evidence.png
```

## 证据五：Terraform 输出

```bash
cd deploy/cloud-rds-dcs
terraform output
```

会输出：

```text
rds_id
rds_private_ips = ["10.254.1.2"]
dcs_id
dcs_private_ip = "10.254.1.49"
```

截图这个输出，能证明资源是 Terraform 创建的。

## 证据六：写一条数据再查 RDS

如果想更强，可以在页面上传一份新合同，然后在 ECS 上执行：

```bash
docker compose -f deploy/ecs/docker-compose.yml \
  exec -T backend python /tmp/verify_rds_dcs.py
```

`RDS_CONTRACTS` 从 5 变成 6，说明页面写入真的进了 RDS。

## 答辩口径

> 本次不是本地数据库。  
> ECS 上只跑 backend 和 frontend 两个容器，没有 db/redis 容器。  
> backend 的 `DATABASE_URL` 指向 RDS 私网 `10.254.1.2:5432`，`REDIS_URL` 指向 DCS 私网 `10.254.1.49:6379`。  
> 健康检查返回 `postgresql+psycopg` + `redis`，RDS 里已有 5 份合同数据。

## 注意

- 不要把带密码的 `DATABASE_URL` / `REDIS_URL` 截图。
- 截图控制台时不要露出账号 AK/SK。
- 资源用完要释放，避免继续计费。
