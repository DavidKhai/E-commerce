<#
  Mot lenh dung het Backend tren Windows:
    powershell -ExecutionPolicy Bypass -File backend\setup-windows.ps1
  Chay tu thu muc goc repo (noi co frontend\ va backend\).
  Lam: kiem tra node/npm -> cai PostgreSQL 17 (winget) -> them psql vao PATH
       -> tao DB ecommerce -> npm install -> prisma migrate -> seed -> start:dev
#>
$ErrorActionPreference = 'Stop'

function Step($msg) { Write-Host "`n=== $msg ===" -ForegroundColor Cyan }
function Ok($msg) { Write-Host "[OK] $msg" -ForegroundColor Green }
function Fail($msg) { Write-Host "[LOI] $msg" -ForegroundColor Red; exit 1 }

$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root 'backend'
$envFile = Join-Path $backend '.env'
if (-not (Test-Path $envFile)) { Fail "Khong thay $envFile" }

Step '1/6 Kiem tra Node.js'
$nodeVer = (node --version) 2>$null
if (-not $nodeVer) { Fail 'Chua cai Node.js 22 LTS. Cai tu https://nodejs.org roi chay lai.' }
Ok "Node $nodeVer"

Step '2/6 Kiem tra npm'
npm.cmd --version > $null 2>&1
if ($LASTEXITCODE -ne 0) { Fail 'npm loi. Cai lai Node.js (kem npm) roi chay lai.' }
Ok 'npm san sang'

Step '3/6 Cai PostgreSQL 17 (neu chua co)'
if (-not (Get-Command psql -ErrorAction SilentlyContinue)) {
  if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
    Fail 'Chua co psql va khong co winget. Cai PostgreSQL thu cong tu https://www.postgresql.org/download/windows/ roi chay lai.'
  }
  Write-Host 'Cai PostgreSQL 17 bang winget (mat vai phut)...'
  winget install -e --id PostgreSQL.PostgreSQL.17 --silent --accept-package-agreements --accept-source-agreements
  if ($LASTEXITCODE -ne 0) { Fail 'winget cai that bai. Cai thu cong roi chay lai script.' }
  $pgBin = Get-ChildItem 'C:\Program Files\PostgreSQL' -Directory | Sort-Object Name -Descending |
    Select-Object -First 1 | ForEach-Object { Join-Path $_.FullName 'bin' }
  if ($pgBin -and (Test-Path (Join-Path $pgBin 'psql.exe'))) {
    $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
    if ($userPath -notlike "*$pgBin*") {
      [Environment]::SetEnvironmentVariable('Path', "$userPath;$pgBin", 'User')
    }
    $env:Path += ";$pgBin"
  }
}
if (-not (Get-Command psql -ErrorAction SilentlyContinue)) {
  Fail 'Xong cai dat nhung van khong thay psql. Mo terminal moi roi chay lai, hoac cai thu cong.'
}
Ok 'psql san sang'

Step '4/6 Tao database ecommerce (neu chua co)'
$env:PGPASSWORD = 'postgres'
$dbExists = psql -U postgres -h localhost -tAc "SELECT 1 FROM pg_database WHERE datname='ecommerce'"
if ($dbExists -ne '1') {
  psql -U postgres -h localhost -c 'CREATE DATABASE ecommerce;'
  Ok 'Da tao DB ecommerce'
} else {
  Ok 'DB ecommerce da ton tai'
}

Step '5/6 Cai dependencies + migrate + seed'
Set-Location $backend
npm.cmd install
if ($LASTEXITCODE -ne 0) { Fail 'npm install that bai. Kiem tra mang roi chay lai.' }
npm.cmd exec prisma generate
if (Test-Path (Join-Path $backend 'prisma\migrations')) {
  npm.cmd exec prisma migrate deploy
} else {
  npm.cmd exec prisma migrate dev --name init
}
if ($LASTEXITCODE -ne 0) { Fail 'migrate that bai. Kiem tra DATABASE_URL trong backend\.env.' }
npm.cmd run prisma:seed
Ok 'Migrate + seed xong (admin: admin@example.com / Admin123! - doi ngay sau khi login)'

Step '6/6 Chay Backend'
Write-Host 'Backend se chay tai http://localhost:3000/api (Ctrl+C de dung)' -ForegroundColor Yellow
npm.cmd run start:dev
