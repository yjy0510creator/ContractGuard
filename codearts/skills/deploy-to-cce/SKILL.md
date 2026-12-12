---
name: contractguard-deploy-cce
description: 将契约盾前后端构建为容器镜像，推送到华为云 SWR，并通过 kubectl/CCE 完成部署、探针检查、Ingress 绑定与回滚。
---

# 华为云 CCE 部署 Skill

## 前置条件

- 已创建 CCE 集群，且节点与 RDS / DCS 在同一 VPC
- 已创建 SWR 组织与镜像仓库
- 已安装 `docker`、`kubectl`，并配置 CCE kubeconfig
- 已按 `rds-redis-provision` 创建 `contractguard-secrets`

## 1. 构建镜像

```bash
export REGION=cn-north-4
export ORG=YOUR_ORG
export TAG=1.0.0
export SWR=swr.${REGION}.myhuaweicloud.com

docker build -t ${SWR}/${ORG}/contractguard-backend:${TAG} ./backend
docker build -t ${SWR}/${ORG}/contractguard-frontend:${TAG} ./frontend

docker push ${SWR}/${ORG}/contractguard-backend:${TAG}
docker push ${SWR}/${ORG}/contractguard-frontend:${TAG}
```

## 2. 配置镜像拉取密钥

```bash
kubectl create namespace contractguard --dry-run=client -o yaml | kubectl apply -f -
kubectl -n contractguard create secret docker-registry swr-secret \
  --docker-server=${SWR} \
  --docker-username=${SWR_USER} \
  --docker-password=${SWR_PASSWORD}
```

## 3. 修改并应用清单

```bash
# 将 deploy/k8s/contractguard.yaml 中的 YOUR_ORG、域名、镜像 tag 替换为真实值
kubectl apply -f deploy/k8s/contractguard.yaml
kubectl -n contractguard rollout status deploy/backend --timeout=180s
kubectl -n contractguard rollout status deploy/frontend --timeout=180s
```

## 4. 验证

```bash
kubectl -n contractguard get pods,svc,ingress
kubectl -n contractguard port-forward svc/backend 8000:8000
curl http://127.0.0.1:8000/api/health
```

期望：

```json
{"status":"ok","llm_provider":"maas","database":"postgresql","cache":"redis"}
```

浏览器访问 Ingress 域名，使用演示账号登录，走完「上传 → 审查 → 问答 → 版本对比 → 导出报告」。

## 5. 回滚

```bash
kubectl -n contractguard rollout undo deploy/backend
kubectl -n contractguard rollout status deploy/backend
```

## 6. 演示前的检查清单

- [ ] `/api/health` 的 `database=postgresql`、`cache=redis`
- [ ] MaaS Key 有效，`provider` 显示 `maas` 或 `maas-fallback`
- [ ] 上传一份示例合同，20 项风险能正常显示
- [ ] 合同问答能返回原文引用
- [ ] 报告页可以打印为 PDF
- [ ] Ingress HTTPS 证书有效
- [ ] 已准备离线 Mock 兜底（`LLM_PROVIDER=mock`）

## 常见问题

| 现象 | 排查 |
| --- | --- |
| Pod `ImagePullBackOff` | 检查 `swr-secret`、镜像地址、区域是否一致 |
| 后端启动报数据库连接失败 | 检查 RDS 安全组、VPC、密码 URL 编码 |
| `cache=memory` | `REDIS_URL` 未配置或 DCS 不可达，检查安全组 6379 |
| 上传 413 | 调整 Ingress / Nginx `client_max_body_size` |
| MaaS 超时 | 检查出网、Endpoint、Key；系统会自动回退 Mock |
