$ErrorActionPreference = 'Continue'
if ($env:PGBIN_USED -and $env:PGDATA_USED) {
  $logs = Join-Path $env:RUNNER_TEMP 'logs'
  $stop = Start-Process -FilePath (Join-Path $env:PGBIN_USED 'pg_ctl.exe') -ArgumentList @('stop', '-D', "`"$env:PGDATA_USED`"", '-m', 'fast') `
    -RedirectStandardOutput (Join-Path $logs 'pg_stop.out.log') -RedirectStandardError (Join-Path $logs 'pg_stop.err.log') -PassThru -WindowStyle Hidden
  if (-not $stop.WaitForExit(30000)) { Write-Host 'pg_ctl stop did not return in 30 s' }
}
exit 0
