# 启动本机便携版 PostgreSQL 18 + Redis（E 盘环境）
$ErrorActionPreference = "Stop"

$pgBin = "E:\dev\pgsql18-full\pgsql\bin"
$pgData = "E:\dev\pg18-data"
$redisDir = "E:\dev\redis"

if (-not (Test-Path "$pgBin\pg_ctl.exe")) {
    throw "找不到 PostgreSQL：$pgBin"
}
if (-not (Test-Path "$redisDir\redis-server.exe")) {
    throw "找不到 Redis：$redisDir"
}

& "$pgBin\pg_isready.exe" -h 127.0.0.1 -p 5432 -U contractguard *> $null
if ($LASTEXITCODE -ne 0) {
    Write-Host "starting PostgreSQL..."
    & "$pgBin\pg_ctl.exe" -D $pgData -l "E:\dev\pg18.log" -o '"-p 5432"' start
} else {
    Write-Host "PostgreSQL already running"
}

$redis = Get-NetTCPConnection -LocalPort 6379 -State Listen -ErrorAction SilentlyContinue
if (-not $redis) {
    Write-Host "starting Redis..."
    Start-Process -FilePath "$redisDir\redis-server.exe" `
        -ArgumentList "--port", "6379", "--appendonly", "yes" `
        -WorkingDirectory $redisDir -WindowStyle Hidden
    Start-Sleep -Seconds 1
} else {
    Write-Host "Redis already running"
}

& "$pgBin\pg_isready.exe" -h 127.0.0.1 -p 5432 -U contractguard
& "$redisDir\redis-cli.exe" -h 127.0.0.1 -p 6379 ping
