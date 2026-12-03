# D292: the server suite on Windows, one `bun test <file>` per test file, each with a time limit.
# Why not only `bun run test:server:sharded`: its first run on a Windows runner (PR 790) ran shards 1 to 7
# in 3 minutes and then shard 8 for 67 minutes with no output, because the script keeps a shard's stderr
# until the shard ends, so one hanging test file hides which one it is. Here a file that does not end in
# $FileLimit seconds is stopped (by its process id, with its children) and reported as a timeout.
# Writes <LogDir>\suite-results.tsv and <LogDir>\files\<file>.log for each file that did not pass.
param([string]$LogDir, [int]$FileLimit = 180, [int]$TotalLimitMinutes = 40, [int]$Skip = 0)
$ErrorActionPreference = 'Continue'
New-Item -ItemType Directory -Force -Path (Join-Path $LogDir 'files') | Out-Null
$tsv = Join-Path $LogDir 'suite-results.tsv'
"file`tstatus`tpass`tfail`tseconds`tfirst error" | Set-Content $tsv -Encoding utf8
$files = Get-ChildItem -Path 'server/tests' -Recurse -Filter '*.test.ts' | ForEach-Object { $_.FullName.Substring((Get-Location).Path.Length + 1).Replace('\', '/') } | Sort-Object
if ($env:SUITE_ONLY) {
  $only = $env:SUITE_ONLY -split '[,\s]+' | Where-Object { $_ }
  $files = $files | Where-Object { $only -contains $_ }
}
Write-Host "$($files.Count) test files"
$bun = (Get-Command bun).Source
$started = Get-Date
$tp = 0; $tf = 0; $nfail = 0; $nok = 0; $ntimeout = 0; $nunread = 0; $nnot = 0
foreach ($f in $files) {
  if (((Get-Date) - $started).TotalMinutes -gt $TotalLimitMinutes) {
    "$f`tnot run (total limit)`t`t`t`t" | Add-Content $tsv -Encoding utf8; $nnot++; continue
  }
  $safe = $f.Replace('/', '__')
  $out = Join-Path $LogDir "files\$safe.out"
  $err = Join-Path $LogDir "files\$safe.err"
  $t0 = Get-Date
  $p = Start-Process -FilePath $bun -ArgumentList @('test', $f) -RedirectStandardOutput $out -RedirectStandardError $err -PassThru -WindowStyle Hidden
  $done = $p.WaitForExit($FileLimit * 1000)
  if (-not $done) { & taskkill /PID $p.Id /T /F *> $null }
  $secs = [math]::Round(((Get-Date) - $t0).TotalSeconds, 1)
  $text = ((Get-Content $out, $err -ErrorAction SilentlyContinue) -join "`n") -replace '\x1b\[[0-9;]*m', ''
  $pass = [regex]::Match($text, '(?m)^\s*(\d+) pass').Groups[1].Value
  $fail = [regex]::Match($text, '(?m)^\s*(\d+) fail').Groups[1].Value
  $first = ''
  $m = [regex]::Match($text, '(?m)^(error|\w*Error)[: ].*$')
  if ($m.Success) { $first = $m.Value.Trim() } else {
    $m = [regex]::Match($text, '(?m)^\(fail\) .*$'); if ($m.Success) { $first = $m.Value.Trim() }
  }
  if ($first.Length -gt 220) { $first = $first.Substring(0, 220) }
  if (-not $done) { $status = 'TIMEOUT'; $ntimeout++ }
  elseif ($p.ExitCode -eq 0 -and $pass) { $status = 'pass'; $nok++ }
  elseif ($pass) { $status = 'FAIL'; $nfail++ }
  else { $status = 'NO SUMMARY'; $nunread++ }
  if ($pass) { $tp += [int]$pass }
  if ($fail) { $tf += [int]$fail }
  "$f`t$status`t$pass`t$fail`t$secs`t$first" | Add-Content $tsv -Encoding utf8
  if ($status -eq 'pass') { Remove-Item $out, $err -ErrorAction SilentlyContinue }
  else {
    "$status $f ($secs s): $first" | Write-Host
    # The first error with its context, so the job log alone says why (the artifact is not reachable from every place).
    $all = $text -split "`n"
    $at = 0; for ($i = 0; $i -lt $all.Count; $i++) { if ($all[$i] -match '^(error|\w*Error)[: ]') { $at = $i; break } }
    $all | Select-Object -Skip $at -First 60 | ForEach-Object { Write-Host "    | $_" }
    $all | Where-Object { $_ -match '^\(fail\)' } | Select-Object -First 4 | ForEach-Object { Write-Host "    | $_" }
  }
}
$line = "=== $($files.Count) files: $nok pass, $nfail fail, $ntimeout timeout, $nunread no summary, $nnot not run; tests: $tp pass / $tf fail; $([math]::Round(((Get-Date) - $started).TotalMinutes, 1)) min ==="
Write-Host $line
$line | Set-Content (Join-Path $LogDir 'suite-totals.txt') -Encoding utf8
if ($nfail + $ntimeout + $nunread + $nnot -gt 0) { exit 1 }
