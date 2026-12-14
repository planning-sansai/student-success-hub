param(
  [string]$MySqlDump = 'C:\xampp8.2\mysql\bin\mysqldump.exe',
  [string]$Database = 'student_success_hub',
  [string]$User = 'root',
  [string]$Password = ''
)

$ErrorActionPreference = 'Stop'
$targetDirectory = Join-Path $PSScriptRoot 'package\student-success-hub-api\database'
$target = Join-Path $targetDirectory 'current-data.sql'
$temporaryTarget = Join-Path $targetDirectory 'current-data.tmp.sql'
New-Item -ItemType Directory -Path $targetDirectory -Force | Out-Null

$arguments = @('--single-transaction','--routines','--triggers','--default-character-set=utf8mb4',"--user=$User","--result-file=$temporaryTarget",$Database)
if ($Password -ne '') { $arguments = @("--password=$Password") + $arguments }
& $MySqlDump @arguments
if ($LASTEXITCODE -ne 0) {
  if (Test-Path -LiteralPath $temporaryTarget) { Remove-Item -LiteralPath $temporaryTarget -Force }
  throw "mysqldump failed with exit code $LASTEXITCODE"
}
if (-not (Test-Path -LiteralPath $temporaryTarget) -or (Get-Item -LiteralPath $temporaryTarget).Length -eq 0) {
  if (Test-Path -LiteralPath $temporaryTarget) { Remove-Item -LiteralPath $temporaryTarget -Force }
  throw 'mysqldump created an empty backup'
}
Move-Item -LiteralPath $temporaryTarget -Destination $target -Force

Write-Host "Database backup ready: $target"
