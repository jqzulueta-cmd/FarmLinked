# Exports the MySQL database, rebuilds the front end and zips the system into backups\
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

# database settings come from .env
$cfg = @{ DB_HOST = '127.0.0.1'; DB_PORT = '3306'; DB_DATABASE = 'farmlinked'; DB_USERNAME = 'root'; DB_PASSWORD = '' }
Get-Content '.env' | ForEach-Object {
    if ($_ -match '^(DB_[A-Z]+)=(.*)$') { $cfg[$matches[1]] = $matches[2].Trim().Trim('"') }
}

$mysqldump = 'C:\xampp\mysql\bin\mysqldump.exe'
if (-not (Test-Path $mysqldump)) { throw "mysqldump not found at $mysqldump" }

Write-Host '1/3 Exporting the database...'
$tmp = 'database\dump\farmlinked.tmp.sql'
if ($cfg.DB_PASSWORD) { $env:MYSQL_PWD = $cfg.DB_PASSWORD }
& $mysqldump "--host=$($cfg.DB_HOST)" "--port=$($cfg.DB_PORT)" "--user=$($cfg.DB_USERNAME)" "--result-file=$tmp" $cfg.DB_DATABASE
if ($LASTEXITCODE -ne 0) { throw 'Database export failed. Start MySQL in XAMPP, then run this again.' }
Move-Item -Force $tmp 'database\dump\farmlinked.sql'

Write-Host '2/3 Building the pages...'
if (Test-Path 'node_modules') {
    & npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw 'npm run build failed, so no zip was made.' }
}

Write-Host '3/3 Zipping...'
New-Item -ItemType Directory -Force 'backups' | Out-Null
$zip = "backups\FarmLinked_$(Get-Date -Format 'yyyy-MM-dd_HHmm').zip"
$skip = 'node_modules', '.git', '.claude', './backups', '.env', 'public/hot', 'public/storage', 'storage/logs/*.log',
        'storage/framework/sessions/*', 'storage/framework/cache/data/*', 'storage/framework/views/*.php'
$tarArgs = @('-a', '-c', '-f', $zip) + ($skip | ForEach-Object { "--exclude=$_" }) + @('.')
& "$env:SystemRoot\System32\tar.exe" @tarArgs
if ($LASTEXITCODE -ne 0) { throw 'Zipping failed.' }

# check that nothing important is missing
$list = & "$env:SystemRoot\System32\tar.exe" -t -f $zip
$need = 'database/dump/farmlinked.sql', 'storage/app/public/products/', 'public/images/', 'public/build/manifest.json', 'vendor/autoload.php', '.env.example'
$missing = $need | Where-Object { $n = $_; -not ($list | Where-Object { $_ -like "*$n*" }) }
if ($missing) { throw "The zip is missing: $($missing -join ', ')" }
$images = @($list | Where-Object { $_ -match '\.(jpe?g|png|svg|webp|gif)$' -and $_ -notmatch 'vendor/' }).Count
Write-Host "Done: $root\$zip  (database + $images images included)" -ForegroundColor Green
