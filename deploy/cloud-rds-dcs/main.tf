terraform {
  required_version = ">= 1.9.0"
  required_providers {
    huaweicloud = {
      source  = "huaweicloud/huaweicloud"
      version = "~> 1.90.0"
    }
  }
}

variable "region" {
  type    = string
  default = "cn-north-4"
}

variable "password" {
  type      = string
  sensitive = true
}

variable "rds_password" {
  type      = string
  sensitive = true
}

variable "vpc_cidr" {
  type    = string
  default = "10.254.0.0/16"
}

variable "subnet_cidr" {
  type    = string
  default = "10.254.1.0/24"
}

provider "huaweicloud" {
  region = var.region
}

data "huaweicloud_availability_zones" "az" {}

resource "huaweicloud_vpc" "main" {
  name = "contractguard-vpc"
  cidr = var.vpc_cidr
}

resource "huaweicloud_vpc_subnet" "main" {
  vpc_id     = huaweicloud_vpc.main.id
  name       = "contractguard-subnet"
  cidr       = var.subnet_cidr
  gateway_ip = cidrhost(var.subnet_cidr, 1)
}

resource "huaweicloud_networking_secgroup" "data" {
  name        = "contractguard-data-sg"
  description = "RDS/DCS only from contractguard subnet"
}

resource "huaweicloud_networking_secgroup_rule" "rds" {
  security_group_id = huaweicloud_networking_secgroup.data.id
  direction         = "ingress"
  ethertype         = "IPv4"
  protocol          = "tcp"
  port_range_min    = 5432
  port_range_max    = 5432
  remote_ip_prefix  = var.subnet_cidr
}

resource "huaweicloud_networking_secgroup_rule" "redis" {
  security_group_id = huaweicloud_networking_secgroup.data.id
  direction         = "ingress"
  ethertype         = "IPv4"
  protocol          = "tcp"
  port_range_min    = 6379
  port_range_max    = 6379
  remote_ip_prefix  = var.subnet_cidr
}

resource "huaweicloud_networking_secgroup_rule" "egress" {
  security_group_id = huaweicloud_networking_secgroup.data.id
  direction         = "egress"
  ethertype         = "IPv4"
  protocol          = "tcp"
  port_range_min    = 1
  port_range_max    = 65535
  remote_ip_prefix  = "0.0.0.0/0"
}

resource "huaweicloud_rds_instance" "pg" {
  name              = "contractguard-rds"
  flavor            = "rds.pg.n1.large.2"
  vpc_id            = huaweicloud_vpc.main.id
  subnet_id         = huaweicloud_vpc_subnet.main.id
  security_group_id = huaweicloud_networking_secgroup.data.id
  availability_zone = [data.huaweicloud_availability_zones.az.names[0]]

  db {
    type     = "PostgreSQL"
    version  = "16"
    password = var.rds_password
  }

  volume {
    type = "CLOUDSSD"
    size = 40
  }

  charging_mode = "postPaid"
  time_zone     = "UTC+08:00"
}

data "huaweicloud_dcs_flavors" "redis" {
  capacity       = 1
  engine_version = "7.0"
}

resource "huaweicloud_dcs_instance" "redis" {
  name               = "contractguard-redis"
  engine             = "Redis"
  engine_version     = "7.0"
  capacity           = 1
  flavor             = data.huaweicloud_dcs_flavors.redis.flavors[0].name
  availability_zones = slice(data.huaweicloud_availability_zones.az.names, 0, 2)
  vpc_id             = huaweicloud_vpc.main.id
  subnet_id          = huaweicloud_vpc_subnet.main.id
  security_group_id  = huaweicloud_networking_secgroup.data.id
  password           = var.password
  charging_mode      = "postPaid"

  lifecycle {
    ignore_changes = [
      security_group_id,
      whitelist_enable,
      whitelists,
    ]
  }
}

output "vpc_id" {
  value = huaweicloud_vpc.main.id
}

output "subnet_id" {
  value = huaweicloud_vpc_subnet.main.id
}

output "rds_id" {
  value = huaweicloud_rds_instance.pg.id
}

output "rds_private_ips" {
  value = huaweicloud_rds_instance.pg.private_ips
}

output "dcs_id" {
  value = huaweicloud_dcs_instance.redis.id
}

output "dcs_private_ip" {
  value = huaweicloud_dcs_instance.redis.private_ip
}
