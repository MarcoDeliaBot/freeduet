# D292: reads the log of `bun run test:server:sharded` and writes, to the job summary and to a file, the
# totals, the failing files, and the first error line before each failing test. Information, not a gate.
param([string]$Log, [string]$Out)
$ErrorActionPreference = 'Continue'
$lines = Get-Content -LiteralPath $Log -ErrorAction SilentlyContinue
$file = '(before any file)'
$lastError = ''
$fails = New-Object System.Collections.Generic.List[object]
$unhandled = New-Object System.Collections.Generic.List[string]
foreach ($l in $lines) {
  if ($l -match '^(server[\\/]tests[\\/]\S+\.test\.ts):\s*$') { $file = $Matches[1]; $lastError = ''; continue }
  if ($l -match '^\s*(error|Error|TypeError|AssertionError|RangeError)\b.*') { if (-not $lastError) { $lastError = $l.Trim() } }
  if ($l -match '^\(fail\)\s+(.*)$') {
    $fails.Add([pscustomobject]@{ File = $file; Test = $Matches[1]; Error = $lastError })
    $lastError = ''
  }
  if ($l -match '^# Unhandled error') { $unhandled.Add("$file :: $l") }
}
$o = New-Object System.Collections.Generic.List[string]
$total = ($lines | Where-Object { $_ -match '^=== \d+ shards' } | Select-Object -Last 1)
$o.Add("Totals: $total")
$o.Add("Failing tests: $($fails.Count) in $(@($fails | Select-Object -ExpandProperty File -Unique).Count) files")
$o.Add('')
foreach ($g in ($fails | Group-Object File)) {
  $o.Add("FILE $($g.Name) ($($g.Count) failing)")
  $o.Add("    first error: $(($g.Group | Where-Object { $_.Error } | Select-Object -First 1).Error)")
  foreach ($t in ($g.Group | Select-Object -First 3)) { $o.Add("    (fail) $($t.Test)") }
}
if ($unhandled.Count -gt 0) { $o.Add(''); $o.Add('Unhandled errors between tests:'); $unhandled | Select-Object -First 40 | ForEach-Object { $o.Add("    $_") } }
$o | Set-Content -LiteralPath $Out -Encoding utf8
$o | Select-Object -First 400 | ForEach-Object { Write-Host $_ }
