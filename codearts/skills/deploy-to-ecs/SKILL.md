---
name: contractguard-deploy-ecs
description: 用一台华为云 ECS + Docker Compose 部署契约盾，连接已有 RDS PostgreSQL 与 DCS Redis；不依赖 CCE/OBS。
---

# 契约盾 ECS 部署 Skill

适用：赛题允许 ECS 部署、暂无 CCE 权限，或需要快速出云上 Demo。

## 输入

| 参数 | 说明 |
| --- | --- |
| `region` | 例如 `cn-east-3` |
| `vpc_id` / `subnet_id` | 与 RDS / DCS 同 VPC |
| `ecs_ip` | ECS 公网 IP |
| `ssh_key` | 登录私钥路径 |
| `DATABASE_URL` | RDS 连接串（不写入 Git） |
| `REDIS_URL` | DCS 连接串（不写入 Git） |

## 步骤

### 1. 创建 ECS

控制台：**计算 > 弹性云服务器 ECS > 购买**

- 规格：2 vCPU / 4GB 起
- 镜像：Ubuntu 22.04
- 网络：与 RDS / DCS 同 VPC
- 安全组：仅放行 22（你的公网 IP `/32`）、80、443
- 绑定 EIP

### 2. 安装 Docker

```bash
ssh -i <key> root@<ecs_ip>
curl -fsSL https://get.docker.com | sh
systemctl enable --now docker
```

### 3. 上传代码

在本地：

```powershell
scp -i <key> -r E:\HuaweiICT2026\ContractGuard root@<ecs_ip>:/opt/contractguard
```

不要上传 `.env`、`.venv`、`node_modules`、真实合同、CUAD 数据。

### 4. 写生产环境变量

在 ECS 上创建 `/opt/contractguard/backend/.env`：

```dotenv
APP_ENV=production
SECRET_KEY=<至少32位随机值>
DATABASE_URL=postgresql+psycopg://...
REDIS_URL=redis://...
STORAGE_BACKEND=local
LLM_PROVIDER=mock
QUEUE_BACKEND=db
ALLOW_ORIGINS=https://<你的域名或IP>
```

如果使用 MaaS，改 `LLM_PROVIDER=maas` 并填 `LLM_BASE_URL/API_KEY/MODEL`。

### 5. 启动

```bash
cd /opt/contractguard
docker compose up -d --build
docker compose ps
```

如果使用仓库的 `docker-compose.yml`，它默认包含本地 db/redis；连接云 RDS/DCS 时，改用只启动 backend/frontend 的 compose 覆盖文件，或把 `DATABASE_URL` / `REDIS_URL` 指向云服务。

### 6. 迁移 + 验证

```bash
docker compose exec backend alembic upgrade head
curl http://127.0.0.1:8000/api/health
```

期望：

```json
{"status":"ok","database":"postgresql+psycopg","cache":"redis"}
```

### 7. 反向代理 + HTTPS

- Nginx 反代 `/api` 到 `127.0.0.1:8000`
- 静态文件指向 `frontend/dist`
- 用 Certbot 或华为云证书配 HTTPS

## 证据

- ECS 详情截图
- 安全组规则截图
- `docker compose ps`
- `/api/health` 返回 PostgreSQL + Redis
- 浏览器打开云上地址的录屏

## 安全

- 不开放 5432 / 6379 到公网
- SSH 只允许你的 IP
- `.env` 权限 600
- 不使用 root 跑应用（可选：创建 `contractguard` 用户）
- 定期更新镜像和系统补丁
