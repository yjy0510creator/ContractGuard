# 在 CodeArts IDE 终端运行，生成一份可截图的测试/构建证据。
$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$evidenceDir = Join-Path $root "docs\evidence"
New-Item -ItemType Directory -Force -Path $evidenceDir | Out-Null
$log = Join-Path $evidenceDir "codearts-run-$stamp.log"

function Write-And-Log($text) {
    Write-Host $text
    Add-Content -Path $log -Value $text -Encoding UTF8
}

Write-And-Log "ContractGuard CodeArts evidence"
Write-And-Log "time: $(Get-Date -Format o)"
Write-And-Log "root: $root"
Write-And-Log "commit: $(git rev-parse --short HEAD 2>$null)"
Write-And-Log "python: $(& "$root\backend\.venv\Scripts\python.exe" --version 2>&1)"
Write-And-Log "node: $(& node --version 2>&1)"
Write-And-Log ""

# 使用独立的 SQLite 测试库，避免污染本机 PostgreSQL 演示数据。
$env:PYTHONPATH = Join-Path $root "backend"
$env:DATABASE_URL = "sqlite:///$($root.Replace('\','/'))/backend/data/codearts-evidence.db"
$env:REDIS_URL = ""

$testDb = Join-Path $root "backend\data\codearts-evidence.db"
Remove-Item -Force -ErrorAction SilentlyContinue $testDb

Write-And-Log "=== backend pytest ==="
Push-Location (Join-Path $root "backend")
& ".\.venv\Scripts\python.exe" -m pytest -q 2>&1 | Tee-Object -FilePath $log -Append
$pytestExit = $LASTEXITCODE
Pop-Location
Remove-Item -Force -ErrorAction SilentlyContinue $testDb

Write-And-Log ""
Write-And-Log "=== frontend build ==="
Push-Location (Join-Path $root "frontend")
& npm run build 2>&1 | Tee-Object -FilePath $log -Append
$buildExit = $LASTEXITCODE
Pop-Location

Write-And-Log ""
Write-And-Log "=== result ==="
Write-And-Log "pytest_exit=$pytestExit"
Write-And-Log "build_exit=$buildExit"
if ($pytestExit -eq 0 -and $buildExit -eq 0) {
    Write-And-Log "RESULT: PASS"
} else {
    Write-And-Log "RESULT: FAIL"
}
Write-And-Log "log: $log"

if ($pytestExit -ne 0 -or $buildExit -ne 0) {
    exit 1
}
