<#
.SYNOPSIS
  Creates a timestamped MySQL 8.x backup of the `certisafe` database.

.DESCRIPTION
  Uses mysqldump with --single-transaction so InnoDB tables are exported
  consistently without locking reads. Credentials come from parameters or
  environment variables (DB_USERNAME, DB_PASSWORD) — never hardcoded.

.EXAMPLE
  $env:DB_USERNAME = "root"
  .\database\scripts\backup.ps1
#>
[CmdletBinding()]
param(
  [string]$DbHost = $(if ($env:DB_HOST) { $env:DB_HOST } else { "localhost" }),
  [int]$Port = $(if ($env:DB_PORT) { [int]$env:DB_PORT } else { 3306 }),
  [string]$Database = $(if ($env:DB_NAME) { $env:DB_NAME } else { "certisafe" }),
  [string]$Username = $(if ($env:DB_USERNAME) { $env:DB_USERNAME } else { "root" }),
  [string]$OutputDir = (Join-Path $PSScriptRoot "..\backups"),
  [string]$MysqldumpPath = "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqldump.exe"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $MysqldumpPath)) {
  $cmd = Get-Command mysqldump -ErrorAction SilentlyContinue
  if (-not $cmd) {
    throw "mysqldump not found at '$MysqldumpPath' or on PATH. Pass -MysqldumpPath."
  }
  $MysqldumpPath = $cmd.Source
}

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$outFile = Join-Path $OutputDir "${Database}_${timestamp}.sql"

$args = @(
  "--host=$DbHost",
  "--port=$Port",
  "--user=$Username",
  "--single-transaction",
  "--routines",
  "--triggers",
  "--default-character-set=utf8mb4",
  "--databases", $Database,
  "--result-file=$outFile"
)

$hadEnvPwd = $false
if ($env:DB_PASSWORD) {
  $env:MYSQL_PWD = $env:DB_PASSWORD
  $hadEnvPwd = $true
} else {
  $args += "--password"
}

try {
  Write-Host "Backing up '$Database' from ${DbHost}:${Port} -> $outFile"
  & $MysqldumpPath @args
  if ($LASTEXITCODE -ne 0) {
    throw "mysqldump exited with code $LASTEXITCODE."
  }
  $sizeKB = [Math]::Round((Get-Item $outFile).Length / 1KB, 2)
  Write-Host "Backup complete ($sizeKB KB): $outFile"
}
finally {
  if ($hadEnvPwd) {
    Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
  }
}
