$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root "backend"
$python = Join-Path $backend ".venv\Scripts\python.exe"

if (-not (Test-Path $python)) {
  throw "未找到 backend/.venv，请先运行 scripts/start-demo.ps1"
}

Write-Host "重置演示数据（会删除本地 SQLite 数据）..." -ForegroundColor Yellow
Remove-Item -Force -ErrorAction SilentlyContinue `
  (Join-Path $backend "data\contractguard.db"),
  (Join-Path $backend "data\contractguard.db-wal"),
  (Join-Path $backend "data\contractguard.db-shm")

$env:PYTHONPATH = $backend
Push-Location $backend
& $python -c "from app.database import Base, engine, SessionLocal; from app.seed import seed_database; Base.metadata.create_all(bind=engine); db=SessionLocal(); print('seeded:', seed_database(db)); db.close()"
Pop-Location
Write-Host "演示数据已重置。" -ForegroundColor Green
