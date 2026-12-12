param(
  [switch]$Rebuild
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root "backend"
$frontend = Join-Path $root "frontend"
$python = Join-Path $backend ".venv\Scripts\python.exe"

if (-not (Test-Path $python)) {
  Write-Host "未找到 Python 虚拟环境，正在创建..." -ForegroundColor Yellow
  python -m venv (Join-Path $backend ".venv")
  & $python -m pip install -r (Join-Path $backend "requirements.txt")
}

if ($Rebuild -or -not (Test-Path (Join-Path $frontend "dist\index.html"))) {
  Write-Host "正在构建前端..." -ForegroundColor Yellow
  Push-Location $frontend
  npm run build
  Pop-Location
}

Write-Host "启动契约盾演示：http://127.0.0.1:8000" -ForegroundColor Green
Start-Process -FilePath $python `
  -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000" `
  -WorkingDirectory $backend `
  -WindowStyle Minimized

Start-Sleep -Seconds 2
Start-Process "http://127.0.0.1:8000"
Write-Host "演示账号：demo@contractguard.cn / Demo@2026" -ForegroundColor Cyan
