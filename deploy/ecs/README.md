# ECS 最小云上部署

目标：不碰 CCE / OBS，用一台 ECS 跑 backend + frontend，数据库和缓存用 RDS / DCS。

```text
CodeArts Agent（必选，已完成）
  + RDS PostgreSQL
  + DCS Redis
  + ECS + Docker Compose
```

## 0. 前置

- 华为云账号有 RDS / DCS / ECS / VPC 权限
- RDS、DCS、ECS 在同一个 VPC
- 已拿到 RDS / DCS 的内网地址和密码

## 1. RDS PostgreSQL

控制台：**数据库 → 云数据库 RDS → PostgreSQL → 购买**

- 版本：优先 PostgreSQL 16
- 规格：2C4G 起
- 网络：与 ECS 同 VPC
- 数据库：`contractguard`
- 用户：`contractguard`
- 安全组：只放行 ECS 私网 IP 到 5432

创建后用 DAS 执行：

```sql
CREATE EXTENSION IF NOT EXISTS vector;
SELECT extversion FROM pg_extension WHERE extname='vector';
```

如果报 `extension "vector" is not available`，先换支持 pgvector 的 RDS 版本/规格，不要跳过。

## 2. DCS Redis

控制台：**数据库 → 分布式缓存服务 DCS → 购买 Redis**

- 版本：Redis 5/6/7
- 规格：1GB 主备
- 网络：与 ECS 同 VPC
- 开启密码
- 安全组：只放行 ECS 私网 IP 到 6379

## 3. ECS

控制台：**计算 → 弹性云服务器 ECS → 购买**

- 镜像：Ubuntu 22.04
- 规格：2C4G 起
- 网络：与 RDS / DCS 同 VPC
- 安全组：
  - 22：你的公网 IP `/32`
  - 80 / 443：`0.0.0.0/0`
- 绑定 EIP

登录后：

```bash
curl -fsSL https://get.docker.com | sh
systemctl enable --now docker
```

## 4. 上传代码

推荐先推送到 Gitee/GitHub，再在 ECS 上 clone（同时满足开源要求）。

临时方式：

```powershell
cd E:\HuaweiICT2026\ContractGuard
tar --exclude=.venv --exclude=node_modules --exclude=.git -czf contractguard.tgz .
scp -i <key> contractguard.tgz root@<ECS_IP>:/opt/
```

ECS 上：

```bash
cd /opt
mkdir -p contractguard
tar -xzf contractguard.tgz -C contractguard
cd contractguard
```

## 5. 配置环境变量

```bash
cp deploy/ecs/.env.example deploy/ecs/.env
chmod 600 deploy/ecs/.env
nano deploy/ecs/.env
```

填：

```dotenv
APP_ENV=production
SECRET_KEY=<32位随机值>
DATABASE_URL=postgresql+psycopg://contractguard:<密码>@<RDS内网地址>:5432/contractguard
REDIS_URL=redis://:<密码>@<DCS内网地址>:6379/0
DEMO_MODE=true
ALLOW_ORIGINS=http://<ECS公网IP>
STORAGE_BACKEND=local
LLM_PROVIDER=mock
```

## 6. 启动

```bash
docker compose -f deploy/ecs/docker-compose.yml up -d --build
docker compose -f deploy/ecs/docker-compose.yml exec backend alembic upgrade head
docker compose -f deploy/ecs/docker-compose.yml ps
```

## 7. 验证

```bash
curl http://127.0.0.1/api/health
curl http://127.0.0.1/api/metrics
```

期望：

```json
{"status":"ok","database":"postgresql+psycopg","cache":"redis"}
```

浏览器打开：

```text
http://<ECS公网IP>
```

## 8. 留证

- RDS 实例详情 / 连接信息截图
- DCS 实例详情截图
- ECS 详情 / 安全组截图
- `docker compose ps`
- `/api/health` 截图
- 浏览器云上 Demo 录屏

## 常见问题

| 问题 | 处理 |
|---|---|
| 容器连不上 RDS | 安全组 / 白名单 / 同 VPC / 端口 |
| `type "vector" does not exist` | RDS 未装 pgvector |
| Redis 连接失败 | 密码里的 `@` `:` 要 URL 编码，或换 DCS 连接串 |
| 502 | 看 `docker compose logs frontend backend` |
| 页面空白 | 检查 frontend 构建和 Nginx `/api` 反代 |
