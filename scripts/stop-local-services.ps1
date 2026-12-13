# 停止本机便携版 PostgreSQL 18 + Redis
$pgBin = "E:\dev\pgsql18-full\pgsql\bin"
$pgData = "E:\dev\pg18-data"

if (Test-Path "$pgBin\pg_ctl.exe") {
    & "$pgBin\pg_ctl.exe" -D $pgData stop -m fast 2>$null
}

$redis = Get-NetTCPConnection -LocalPort 6379 -State Listen -ErrorAction SilentlyContinue
if ($redis) {
    foreach ($procId in ($redis | Select-Object -ExpandProperty OwningProcess -Unique)) {
        Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
    }
}
Write-Host "local services stopped"
