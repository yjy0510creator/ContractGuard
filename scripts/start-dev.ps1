$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root "backend"
$frontend = Join-Path $root "frontend"
$python = Join-Path $backend ".venv\Scripts\python.exe"

if (-not (Test-Path $python)) {
  throw "请先运行 scripts/start-demo.ps1 初始化 Python 环境"
}

Write-Host "后端：http://127.0.0.1:8000" -ForegroundColor Green
Start-Process -FilePath $python `
  -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000", "--reload" `
  -WorkingDirectory $backend

Start-Sleep -Seconds 1
Write-Host "前端：http://127.0.0.1:5173" -ForegroundColor Green
Start-Process -FilePath "npm" -ArgumentList "run", "dev" -WorkingDirectory $frontend
Start-Sleep -Seconds 3
Start-Process "http://127.0.0.1:5173"
