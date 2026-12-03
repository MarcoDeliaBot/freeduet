# D292: a Postgres that is not in a container, made from the binaries the Windows runner image ships.
# Used by .github/workflows/windows-native-suite.yml. Same method as the spike (D291): its own data
# folder, loopback only, a password made now and masked, started through pg_ctl with Start-Process and
# its output in files (a command that leaves a background process is never piped; postgres.exe started
# directly refuses to run as an administrator, pg_ctl drops the rights).
# Writes PGBIN_USED, PGDATA_USED, PG_PORT, PGMAJOR and DATABASE_URL (database `openbot`) to GITHUB_ENV.
param(
  [int]$Port = 54329,
  [int]$MaxConnections = 200,
  [string[]]$ExtraDatabases = @()
)
$ErrorActionPreference = 'Continue'
$spike = Join-Path $env:RUNNER_TEMP 'logs'
New-Item -ItemType Directory -Force -Path $spike | Out-Null
$bin = $null
if ($env:PGBIN -and (Test-Path -LiteralPath (Join-Path $env:PGBIN 'initdb.exe'))) { $bin = $env:PGBIN }
if (-not $bin) {
  $found = Get-ChildItem -Path 'C:\Program Files\PostgreSQL\*\bin\initdb.exe' -ErrorAction SilentlyContinue | Sort-Object FullName | Select-Object -Last 1
  if ($found) { $bin = $found.DirectoryName }
}
if (-not $bin) { Write-Host 'No initdb.exe found'; exit 1 }
Write-Host "PostgreSQL binaries: $bin"
& (Join-Path $bin 'postgres.exe') --version
$password = -join ((1..32) | ForEach-Object { '{0:x}' -f (Get-Random -Maximum 16) })
Write-Host "::add-mask::$password"
$pwfile = Join-Path $spike 'pgpass.txt'
Set-Content -Path $pwfile -Value $password -NoNewline -Encoding ascii
$data = Join-Path $env:RUNNER_TEMP 'pgdata'
& (Join-Path $bin 'initdb.exe') -D $data -U openbot -E UTF8 --auth=scram-sha-256 "--pwfile=$pwfile"
if ($LASTEXITCODE -ne 0) { exit 1 }
$pgout = Join-Path $spike 'pg_ctl.out.log'
$pgerr = Join-Path $spike 'pg_ctl.err.log'
$ctl = Start-Process -FilePath (Join-Path $bin 'pg_ctl.exe') `
  -ArgumentList @('start', '-D', "`"$data`"", '-l', "`"$(Join-Path $spike 'postgres-server.log')`"", '-o', "`"-p $Port -c listen_addresses=127.0.0.1 -c max_connections=$MaxConnections`"") `
  -RedirectStandardOutput $pgout -RedirectStandardError $pgerr -PassThru -WindowStyle Hidden
if (-not $ctl.WaitForExit(30000)) { Write-Host 'pg_ctl start did not return in 30 s' }
Get-Content $pgout, $pgerr -ErrorAction SilentlyContinue | Write-Host
$ready = $false
for ($i = 1; $i -le 60; $i++) {
  & (Join-Path $bin 'pg_isready.exe') -h 127.0.0.1 -p $Port *> $null
  if ($LASTEXITCODE -eq 0) { $ready = $true; Write-Host "Postgres ready after $i s"; break }
  Start-Sleep -Seconds 1
}
if (-not $ready) { Get-Content (Join-Path $spike 'postgres-server.log') -Tail 30 -ErrorAction SilentlyContinue; exit 1 }
$env:PGPASSWORD = $password
foreach ($db in @('openbot') + $ExtraDatabases) {
  & (Join-Path $bin 'createdb.exe') -h 127.0.0.1 -p $Port -U openbot $db
  if ($LASTEXITCODE -ne 0) { exit 1 }
}
$psql = Join-Path $bin 'psql.exe'
$version = & $psql -h 127.0.0.1 -p $Port -U openbot -d openbot -tAc 'show server_version'
$major = & $psql -h 127.0.0.1 -p $Port -U openbot -d openbot -tAc 'show server_version_num'
$maxc = & $psql -h 127.0.0.1 -p $Port -U openbot -d openbot -tAc 'show max_connections'
Write-Host "server_version: $version; max_connections: $maxc"
Add-Content -Path $env:GITHUB_ENV -Value "PGBIN_USED=$bin" -Encoding utf8
Add-Content -Path $env:GITHUB_ENV -Value "PGDATA_USED=$data" -Encoding utf8
Add-Content -Path $env:GITHUB_ENV -Value "PG_PORT=$Port" -Encoding utf8
Add-Content -Path $env:GITHUB_ENV -Value "PG_PASSWORD=$password" -Encoding utf8
Add-Content -Path $env:GITHUB_ENV -Value "PG_VERSION=$version" -Encoding utf8
Add-Content -Path $env:GITHUB_ENV -Value "DATABASE_URL=postgres://openbot:$password@127.0.0.1:$Port/openbot" -Encoding utf8
