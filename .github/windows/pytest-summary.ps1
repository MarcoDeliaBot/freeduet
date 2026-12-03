# D293: the totals of a pytest junit file, and the failing tests grouped by file, in the job summary.
param([string]$Junit, [string]$Title)
if (-not (Test-Path $Junit)) { "## $Title`n`nno junit file: pytest did not finish." | Add-Content $env:GITHUB_STEP_SUMMARY; exit 0 }
[xml]$xml = Get-Content $Junit -Raw
$cases = @($xml.SelectNodes('//testcase'))
$bad = @($cases | Where-Object { $_.failure -or $_.error })
$skipped = @($cases | Where-Object { $_.skipped }).Count
$lines = @("## $Title", '', "tests $($cases.Count), passed $($cases.Count - $bad.Count - $skipped), failed or errored $($bad.Count), skipped $skipped", '', '```')
$bad | Group-Object { ($_.classname -split '\.')[0..1] -join '.' } | Sort-Object Count -Descending | ForEach-Object {
  $lines += "$($_.Count)  $($_.Name)"
  foreach ($c in ($_.Group | Select-Object -First 6)) {
    $node = if ($c.failure) { $c.failure } else { $c.error }
    $msg = ("$($node.message)" -replace '\s+', ' ')
    if ($msg.Length -gt 200) { $msg = $msg.Substring(0, 200) }
    $lines += "    $($c.name): $msg"
  }
}
$lines += '```'
($lines | Select-Object -First 300) -join "`n" | Add-Content -Path $env:GITHUB_STEP_SUMMARY -Encoding utf8
$lines | Select-Object -First 300 | ForEach-Object { Write-Host $_ }
