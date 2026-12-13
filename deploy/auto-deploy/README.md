# auto-deploy 实操单（单台 ECS）

> 历史方案：ECS 单机 Docker Compose 全栈。  
> 最终交付已升级为 **ECS + RDS PostgreSQL + DCS Redis**，见 [docs/17-RDS-DCS部署记录.md](../../docs/17-RDS-DCS部署记录.md)。

目标：用 CodeArts 的 `auto-deploy` Skill，把项目部署到一台华为云 ECS。
用项目根目录的 `docker-compose.yml`，所以 PostgreSQL + Redis 也跑在 ECS 上，**不创建 RDS/DCS**。

> 这条路径完成“作品云上部署”；不完成“Skills 开通 RDS/Redis”。  
> 材料里不能写成 RDS/DCS。

## 已完成的 plan

- Terraform：1.17.3 已安装
- `auto_deploy.py --plan-only`：成功
- `terraform init + validate`：成功
- 计划：`cn-north-4a`，`s6.large.2`（2C4G），40GB SSD，EIP 5Mbps
- 注意：`credentials.csv` 对应的 IAM 项目在 `cn-north-4`，不是控制台当前看的 `cn-east-3`
- 端口：22 / 80 / 8080
- 健康检查：`/api/health`
- 计划文件：[deployment-plan.md](deployment-plan.md)

没有创建任何云资源，没有产生费用。

## 短时间演示（推荐）

只演示几小时，不要买包月：

- 充值少量余额，例如 ¥50
- ECS 选 **按需计费**，不要选 1 个月
- EIP 选 **按流量**，5 Mbps
- 演示 / 录屏 / 截图完成后，立刻执行 `destroy.py`
- 在费用中心确认 ECS / EIP 已释放

如果订单页显示“包月 / 1 个月”，先取消，改按需。

## 2026-12-13 创建成功

充值后第二次 apply 成功：

```text
region: cn-north-4
ECS: ed2a8616-6918-48ba-9b25-9a6bf7717e04
public IP: 1.92.157.177
app: http://1.92.157.177:8080
health: {"database":"postgresql+psycopg","cache":"redis"}
```

这是 ECS 单机 Docker Compose：

```text
backend + frontend + PostgreSQL(pgvector) + Redis
```

没有使用 RDS / DCS。

### 演示后清理（已执行）

2026-12-13 已执行销毁：

```text
Resources: 0 added, 0 changed, 11 destroyed
Terraform state: empty
```

公网地址已不可访问。截图和构建/健康检查记录保留。

录屏/截图完成后执行：

```powershell
$py = "E:\HuaweiICT2026\ContractGuard\backend\.venv\Scripts\python.exe"

& $py "E:\HuaweiICT2026\auto-deploy-main-scripts\scripts\destroy.py" `
  --workdir "E:\HuaweiICT2026\.auto-deploy-contractguard-cn4\terraform" `
  --auto-approve
```

然后在费用中心确认 ECS / EIP 已释放。

## 前置

```text
华为云账号有 ECS / VPC / EIP 创建权限
本机已装 Terraform 1.17+
Git Bash 可用
```

## 1. 设置环境变量

不要把 AK/SK 写进文件或聊天。

```powershell
$env:HW_ACCESS_KEY="<AK>"
$env:HW_SECRET_KEY="<SK>"

$env:PATH="C:\Program Files\Git\bin;C:\Users\16\AppData\Local\Microsoft\WinGet\Packages\Hashicorp.Terraform_Microsoft.Winget.Source_8wekyb3d8bbwe;" + $env:PATH
```

## 2. 只跑 plan（不花钱）

工作目录放在项目外，避免 SSH 私钥被提交：

```powershell
$wd = "E:\HuaweiICT2026\.auto-deploy-contractguard"
$script = "E:\HuaweiICT2026\auto-deploy-main-scripts\scripts\auto_deploy.py"
$py = "E:\HuaweiICT2026\ContractGuard\backend\.venv\Scripts\python.exe"

& $py $script `
  --repo "E:\HuaweiICT2026\ContractGuard" `
  --workdir $wd `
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
  --ssh-cidr "42.88.13.65/32"
```

`42.88.13.65` 是当前网络出口；换了网络要重新查：

```powershell
curl.exe -4 -s https://ifconfig.me
```

## 3. 确认 plan

看：

```text
E:\HuaweiICT2026\.auto-deploy-contractguard\deployment-plan.md
```

确认：

- 区域 `cn-north-4`
- ECS `s6.large.2`
- 40GB
- EIP 5Mbps
- 端口 22 / 80 / 8080
- 健康检查 `/api/health`

## 4. 正式创建（会产生费用）

确认后再执行。把密码换成自己的：

```powershell
& $py $script `
  --repo "E:\HuaweiICT2026\ContractGuard" `
  --workdir $wd `
  --app-name contractguard `
  --region cn-north-4 `
  --flavor-tier small `
  --bandwidth 5 `
  --disk-size 40 `
  --app-port 8080 `
  --network-mode create `
  --resume-from plan `
  --env "SECRET_KEY=<32位随机值>" `
  --env "POSTGRES_PASSWORD=<数据库强密码>" `
  --ssh-cidr "42.88.13.65/32" `
  --yes
```

它会：

```text
创建 VPC / 子网 / 安全组 / ECS / EIP
SSH 上传代码
安装 Docker
docker compose up
验证 /api/health
```

## 5. 访问

```text
http://<ECS公网IP>:8080
```

验证：

```powershell
curl.exe http://<ECS公网IP>:8080/api/health
```

## 6. 证据

- ECS 详情 / EIP
- 安全组 22/80/8080
- `deployment-plan.md`
- `deploy-report.md`
- `/api/health` 截图
- 浏览器云上 Demo 录屏

## 7. 清理

释放前先截图/导出数据：

```powershell
& $py "E:\HuaweiICT2026\auto-deploy-main-scripts\scripts\destroy.py" `
  --workdir "E:\HuaweiICT2026\.auto-deploy-contractguard\terraform"
```

具体参数以 `destroy.py --help` 为准。

## 注意

- `--plan-only` 不会创建资源，不收费。
- 正式执行会创建 ECS + EIP，按控制台计费。
- 不要把 `.auto-deploy-contractguard` 提交到 Git，里面有 SSH 私钥。
- 不要把 AK/SK 发到聊天里。
