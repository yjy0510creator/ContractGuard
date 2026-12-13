# Deployment Plan: contractguard

## Project Analysis

- Type: `fullstack` / `fastapi + vite`
- Runtime: `python + nodejs`
- Strategy: `docker-compose`
- Port: `8080`
- Health endpoint: `/api/health`
- Required env vars: `none detected`
- Provided env keys: `none`
- Missing env keys: `none`
- Missing env override: `disabled`

## Cloud Resource Recommendation

- Region: `cn-north-4`
- Availability zone: `cn-north-4a`
- ECS: `1 instance` (`s6.large.2`)
- Image: `^Ubuntu 22.04.*`
- Reason: Default ECS application sizing.
- Disk: `40GB SSD`
- EIP bandwidth: `5 Mbps`
- Bandwidth charge mode: `traffic`

## Network Plan

- Network mode: `create`
- VPC/subnet create or reuse: `create new`
- Existing VPC/Subnet: `not used` / `not used`
- Open ingress ports only: `22, 80, 8080`
- SSH CIDR: `42.88.13.65/32`
- HTTP 80 open: `yes`
- HTTPS 443 open: `no`
- Application port: `8080` from `0.0.0.0/0`
- Security group ingress rules:

```json
[
  {
    "direction": "ingress",
    "protocol": "tcp",
    "port": 22,
    "source": "42.88.13.65/32",
    "description": "SSH"
  },
  {
    "direction": "ingress",
    "protocol": "tcp",
    "port": 80,
    "source": "0.0.0.0/0",
    "description": "HTTP"
  },
  {
    "direction": "ingress",
    "protocol": "tcp",
    "port": 8080,
    "source": "0.0.0.0/0",
    "description": "Application"
  }
]
```
- Nginx reverse proxy: `yes`
- Domain/HTTPS: `not requested`

## Persistence and Backup

- Application source is deployed under `/opt/auto-deploy/contractguard`.
- Existing deployment directories are backed up before replacement.
- Database or upload volumes were not inferred unless present in compose files; confirm manually if required.

## Cost Drivers

- ECS flavor, EIP bandwidth, and system disk size.
- Exact pricing must be confirmed in Huawei Cloud for the selected region and billing mode.

## Risks and Mitigations

- Port conflict: verify with `ss -tlnp` before service start.
- Resource pressure: monitor memory and disk after launch; upgrade if usage exceeds 80%.
- Dependency install failure: retry with configured China mirrors and show install logs.
- Health check failure: collect recent logs and run rollback.

## Resource Summary JSON

```json
{
  "provider": "huaweicloud",
  "region": "cn-north-4",
  "app_name": "contractguard",
  "template": "ecs-web",
  "ecs": {
    "count": 1,
    "size": "from resource-spec.json",
    "flavor": "s6.large.2",
    "image": "^Ubuntu 22.04.*",
    "availability_zone": "cn-north-4a",
    "system_disk_type": "SSD",
    "system_disk_gb": 40,
    "bandwidth_mbps": 5,
    "bandwidth_charge_mode": "traffic"
  },
  "network": {
    "mode": "create",
    "existing_vpc_id": null,
    "existing_subnet_id": null,
    "vpc_cidr": "10.254.0.0/16",
    "subnet_cidr": "10.254.1.0/24",
    "ingress_ports": [
      22,
      80,
      8080
    ],
    "security": {
      "rules": [
        {
          "direction": "ingress",
          "protocol": "tcp",
          "port": 22,
          "source": "42.88.13.65/32",
          "description": "SSH"
        },
        {
          "direction": "ingress",
          "protocol": "tcp",
          "port": 80,
          "source": "0.0.0.0/0",
          "description": "HTTP"
        },
        {
          "direction": "ingress",
          "protocol": "tcp",
          "port": 8080,
          "source": "0.0.0.0/0",
          "description": "Application"
        },
        {
          "direction": "egress",
          "protocol": "all",
          "source": "0.0.0.0/0",
          "description": "Allow all egress"
        }
      ],
      "ssh_cidr": "42.88.13.65/32",
      "http_open": true,
      "https_open": false,
      "app_port": 8080,
      "app_public_cidr": "0.0.0.0/0"
    },
    "domain": null,
    "nginx_reverse_proxy": true
  },
  "deployment": {
    "strategy": "docker-compose",
    "build_command": null,
    "start_command": "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}",
    "health_endpoint": "/api/health",
    "env": {
      "required_env_keys": [],
      "provided_env_keys": [],
      "missing_env_keys": [],
      "allow_missing_env": false,
      "risk": false
    }
  }
}
```

Proceed only after explicit user confirmation (`y`/`yes`).
