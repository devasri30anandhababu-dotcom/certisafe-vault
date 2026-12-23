<#
.SYNOPSIS
  Restores a MySQL 8.x SQL backup file into the local MySQL server.

.DESCRIPTION
  Verifies the backup file exists and prompts for confirmation before
  importing. Credentials come from parameters or environment variables
  (DB_USERNAME, DB_PASSWORD) — never hardcoded.

.EXAMPLE
  $env:DB_USERNAME = "root"
  .\database\scripts\restore.ps1 -BackupFile .\database\backups\certisafe_20261223_120000.sql
#>
[CmdletBinding(SupportsShouldProcess = $true, ConfirmImpact = "High")]
param(
  [Parameter(Mandatory = $true)]
  [string]$BackupFile,
  [string]$DbHost = $(if ($env:DB_HOST) { $env:DB_HOST } else { "localhost" }),
  [int]$Port = $(if ($env:DB_PORT) { [int]$env:DB_PORT } else { 3306 }),
  [string]$Username = $(if ($env:DB_USERNAME) { $env:DB_USERNAME } else { "root" }),
  [string]$MysqlPath = "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $BackupFile)) {
  throw "Backup file not found: $BackupFile"
}

if (-not (Test-Path $MysqlPath)) {
  $cmd = Get-Command mysql -ErrorAction SilentlyContinue
  if (-not $cmd) {
    throw "mysql client not found at '$MysqlPath' or on PATH. Pass -MysqlPath."
  }
  $MysqlPath = $cmd.Source
}

$resolved = (Resolve-Path $BackupFile).Path
if (-not $PSCmdlet.ShouldProcess("${DbHost}:${Port}", "Restore SQL backup '$resolved'")) {
  return
}

$sqlPath = $resolved -replace '\\', '/'
$args = @(
  "--host=$DbHost",
  "--port=$Port",
  "--user=$Username",
  "--default-character-set=utf8mb4",
  "--execute=source $sqlPath"
)

$hadEnvPwd = $false
if ($env:DB_PASSWORD) {
  $env:MYSQL_PWD = $env:DB_PASSWORD
  $hadEnvPwd = $true
} else {
  $args += "--password"
}

try {
  Write-Host "Restoring '$resolved' into ${DbHost}:${Port}..."
  & $MysqlPath @args
  if ($LASTEXITCODE -ne 0) {
    throw "mysql exited with code $LASTEXITCODE."
  }
  Write-Host "Restore complete."
}
finally {
  if ($hadEnvPwd) {
    Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
  }
}
