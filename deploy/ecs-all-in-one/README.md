# ECS 单机云上部署（最快）

目标：只买一台 ECS，用 Docker Compose 同时跑 frontend / backend / PostgreSQL(pgvector) / Redis。
适合“只做云上部署”的最小方案。

> 这不是 RDS / DCS。  
> 它满足“作品在华为云上部署”，但不满足“用 Skills 开通 RDS/Redis”那一条。  
> 材料里不要写成 RDS/DCS。

## 1. 买 ECS

控制台：**计算 → 弹性云服务器 ECS → 购买**

- 区域：`cn-east-3`
- 镜像：Ubuntu 22.04
- 规格：2C4G
- 系统盘：40GB
- EIP：5Mbps
- 安全组：
  - 22：你的公网 IP `/32`
  - 8080：`0.0.0.0/0`

## 2. 安装 Docker

```bash
ssh -i <key> root@<ECS_IP>
curl -fsSL https://get.docker.com | sh
systemctl enable --now docker
```

## 3. 上传项目

```powershell
cd E:\HuaweiICT2026\ContractGuard
tar --exclude=.venv --exclude=node_modules --exclude=.git -czf contractguard.tgz .
scp -i <key> contractguard.tgz root@<ECS_IP>:/opt/
```

ECS：

```bash
cd /opt
mkdir -p contractguard
tar -xzf contractguard.tgz -C contractguard
cd contractguard
```

## 4. 配置

```bash
cat > .env <<'EOF'
APP_ENV=production
SECRET_KEY=<32位随机值>
POSTGRES_PASSWORD=<数据库强密码>
ALLOW_ORIGINS=http://<ECS公网IP>:8080
DEMO_MODE=true
LLM_PROVIDER=mock
EOF
chmod 600 .env
```

## 5. 启动

```bash
docker compose up -d --build
docker compose exec backend alembic upgrade head
docker compose ps
```

## 6. 访问

```text
http://<ECS公网IP>:8080
```

验证：

```bash
curl http://127.0.0.1:8080/api/health
```

应为：

```json
{"status":"ok","database":"postgresql+psycopg","cache":"redis"}
```

## 7. 证据

- ECS 详情 / 公网 IP
- 安全组规则
- `docker compose ps`
- `/api/health`
- 浏览器云上 Demo 录屏

## 注意

- 这是单机自建数据库，不是 RDS。
- 释放 ECS 会丢失数据，先截图/导出。
- 演示结束释放 ECS 和 EIP，避免继续计费。
