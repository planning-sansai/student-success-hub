param(
  [string]$BaseHref = '/student-success-hub/',
  [string]$ApiSource = 'C:\xampp8.2\htdocs\student-success-hub-api'
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$frontendRoot = Join-Path $projectRoot 'frontend'
$packageRoot = Join-Path $PSScriptRoot 'package'
$webTarget = Join-Path $packageRoot 'student-success-hub'
$apiTarget = Join-Path $packageRoot 'student-success-hub-api'

Push-Location $frontendRoot
try { npm run build -- --base-href $BaseHref } finally { Pop-Location }

if (Test-Path -LiteralPath $packageRoot) { Remove-Item -LiteralPath $packageRoot -Recurse -Force }
New-Item -ItemType Directory -Path $webTarget,$apiTarget,(Join-Path $apiTarget 'uploads'),(Join-Path $apiTarget 'database') -Force | Out-Null

Copy-Item -Path (Join-Path $frontendRoot 'dist\frontend\browser\*') -Destination $webTarget -Recurse -Force
Copy-Item -LiteralPath (Join-Path $ApiSource 'index.php') -Destination $apiTarget
Copy-Item -LiteralPath (Join-Path $ApiSource '.htaccess') -Destination $apiTarget
Copy-Item -LiteralPath (Join-Path $ApiSource 'config.production.example.php') -Destination (Join-Path $apiTarget 'config.php')
Copy-Item -LiteralPath (Join-Path $ApiSource 'uploads\.htaccess') -Destination (Join-Path $apiTarget 'uploads')
Copy-Item -LiteralPath (Join-Path $ApiSource 'database\schema.sql') -Destination (Join-Path $apiTarget 'database')

Write-Host "Deployment package ready: $packageRoot"
Write-Host 'แก้ package\student-success-hub-api\config.php ก่อนนำขึ้นเซิร์ฟเวอร์'
