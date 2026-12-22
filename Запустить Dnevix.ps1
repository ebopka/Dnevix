$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host 'Node.js не найден. Установите Node.js и запустите файл снова.' -ForegroundColor Red
  Read-Host 'Нажмите Enter для выхода'
  exit 1
}

if (-not (Test-Path -LiteralPath 'node_modules\vite\bin\vite.js')) {
  Write-Host 'Устанавливаю зависимости проекта...' -ForegroundColor Cyan
  npm.cmd install
  if ($LASTEXITCODE -ne 0) {
    Read-Host 'Не удалось установить зависимости. Нажмите Enter для выхода'
    exit 1
  }
}

$portInUse = Get-NetTCPConnection -LocalPort 5180 -State Listen -ErrorAction SilentlyContinue
if ($portInUse) {
  Start-Process 'http://127.0.0.1:5180/'
  Write-Host 'Dnevix уже запущен. Открыл его в браузере.' -ForegroundColor Green
  exit 0
}

Write-Host 'Запускаю Dnevix на http://127.0.0.1:5180/' -ForegroundColor Green
npm.cmd run dev '--' '--open'
