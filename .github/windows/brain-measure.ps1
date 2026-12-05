# D298 (phase 5a, docs/design/windows-native.md section 16): runs the built llama-server.exe with the real model on a
# hosted Windows runner and measures it. A runner has 4 vCPU and 16 GB, so every figure here is a floor, not a PC.
#
# What it does, in order: checks the model file against its pinned SHA-256 (fails closed), starts llama-server on 127.0.0.1
# with the flags the launcher uses, waits for /health, and for each thread count asks one short prompt and (for some) a
# prompt of about 3,000 tokens, reading the server's own timings. Then one plain chat completion and one tool call through
# /v1/chat/completions. Then memory (working set, private bytes, peak). If the CPU has AVX-512 it repeats a short run with
# the AVX-512 kernel files taken away, to see what an AVX2-only PC gets from the same build.
# Only the processes started here are stopped (by id).
param(
    [Parameter(Mandatory = $true)][string]$BinDir,
    [Parameter(Mandatory = $true)][string]$ModelFile,
    [Parameter(Mandatory = $true)][string]$CatalogFile,
    [Parameter(Mandatory = $true)][string]$OutFile,
    [int[]]$Threads = @(2, 4),
    [int]$Port = 8190,
    [string]$Label = 'fork'
)
$ErrorActionPreference = 'Stop'
$catalog = Get-Content -Raw -LiteralPath $CatalogFile | ConvertFrom-Json
$report = [ordered]@{ label = $Label }

function Write-Line([string]$Text) { Write-Host $Text }

# -- the model must be the pinned file ---------------------------------------------------------------------------
$size = (Get-Item -LiteralPath $ModelFile).Length
if ($size -ne [int64]$catalog.size) { Write-Host "::error::the model file is $size bytes, the pin says $($catalog.size)"; exit 1 }
$hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $ModelFile).Hash.ToLower()
if ($hash -ne $catalog.sha256) { Write-Host "::error::the model's SHA-256 is $hash, the pin says $($catalog.sha256)"; exit 1 }
Write-Line "model verified: $size bytes, sha256 $hash"

# -- the machine --------------------------------------------------------------------------------------------------
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
$cs = Get-CimInstance Win32_ComputerSystem
$report.machine = [ordered]@{
    cpu = $cpu.Name.Trim(); cores = [int]$cpu.NumberOfCores; logical = [int]$cpu.NumberOfLogicalProcessors
    ramBytes = [int64]$cs.TotalPhysicalMemory; os = (Get-CimInstance Win32_OperatingSystem).Caption
}
Write-Line ("machine: {0}, {1} cores, {2} logical, {3:n1} GB" -f $report.machine.cpu, $report.machine.cores, $report.machine.logical, ($report.machine.ramBytes / 1GB))

$script:Server = $null
function Start-Brain {
    param([string]$Bin, [int]$Thread, [string]$Tag, [string[]]$Extra = @())
    $log = Join-Path $env:RUNNER_TEMP "brain-$Tag"
    $argsList = @('-m', "`"$ModelFile`"", '-t', "$Thread", '-c', '4096', '-ub', '256', '-np', '1', '--cache-ram', '0', '--ctx-checkpoints', '1',
        '--reasoning', 'off', '--host', '127.0.0.1', '--port', "$Port", '--no-webui', '--alias', $catalog.alias) + $Extra
    $clock = [System.Diagnostics.Stopwatch]::StartNew()
    $script:Server = Start-Process -FilePath (Join-Path $Bin 'llama-server.exe') -ArgumentList $argsList -WorkingDirectory $Bin `
        -RedirectStandardOutput "$log.out.log" -RedirectStandardError "$log.err.log" -PassThru -WindowStyle Hidden
    $null = $script:Server.Handle
    for ($i = 0; $i -lt 600; $i++) {
        if ($script:Server.HasExited) { Write-Host "::error::llama-server exited ($($script:Server.ExitCode)); tail of its logs:"; foreach ($f in "$log.out.log", "$log.err.log") { Write-Host "--- $f"; if (Test-Path $f) { Get-Content $f -Tail 40 | ForEach-Object { Write-Host $_ } } }; Write-Host '--- Windows error reports of the last 5 minutes'; try { Get-WinEvent -FilterHashtable @{ LogName = 'Application'; StartTime = (Get-Date).AddMinutes(-5) } -MaxEvents 6 -ErrorAction Stop | Where-Object { $_.ProviderName -match 'Error|Hang' } | ForEach-Object { Write-Host $_.Message } } catch { Write-Host "(none: $($_.Exception.Message))" }; throw 'llama-server did not start' }
        try { $h = Invoke-WebRequest -Uri "http://127.0.0.1:$Port/health" -UseBasicParsing -NoProxy -TimeoutSec 3; if ($h.StatusCode -eq 200) { break } } catch { }
        Start-Sleep -Seconds 1
    }
    if ($i -ge 600) { throw 'llama-server was not ready in 10 minutes' }
    return [math]::Round($clock.Elapsed.TotalSeconds, 1)
}
function Stop-Brain {
    if ($null -ne $script:Server -and -not $script:Server.HasExited) { Stop-Process -Id $script:Server.Id -Force; $null = $script:Server.WaitForExit(30000) }
    $script:Server = $null
}
function Invoke-Chat {
    param($Body, [int]$TimeoutSec = 900)
    $json = $Body | ConvertTo-Json -Depth 12
    return Invoke-RestMethod -Uri "http://127.0.0.1:$Port/v1/chat/completions" -Method Post -ContentType 'application/json' -Body $json -NoProxy -TimeoutSec $TimeoutSec
}
function Measure-Prompt {
    param([string]$Text, [int]$MaxTokens = 48, [int]$TimeoutSec = 900)
    $wall = [System.Diagnostics.Stopwatch]::StartNew()
    $r = Invoke-Chat -Body @{ model = $catalog.alias; messages = @(@{ role = 'user'; content = $Text }); max_tokens = $MaxTokens; temperature = 0; stream = $false } -TimeoutSec $TimeoutSec
    $wall.Stop()
    $t = $r.timings
    return [ordered]@{
        promptTokens = [int]$t.prompt_n; promptMs = [math]::Round([double]$t.prompt_ms); promptTokPerSec = [math]::Round([double]$t.prompt_per_second, 1)
        generatedTokens = [int]$t.predicted_n; generateTokPerSec = [math]::Round([double]$t.predicted_per_second, 2)
        firstTokenSec = [math]::Round(([double]$t.prompt_ms + ([double]$t.predicted_ms / [math]::Max(1, [int]$t.predicted_n))) / 1000, 1)
        wallSec = [math]::Round($wall.Elapsed.TotalSeconds, 1)
    }
}
$long = ((1..125 | ForEach-Object { "Sentence $_ of the long prompt: the quick brown fox jumps over the lazy dog near the river bank." }) -join ' ') + ' Now say OK.'

# -- does it start? If not, try the ways that might (kept honest in the report) -------------------------------------------
$avx512 = @(Get-ChildItem -LiteralPath $BinDir -Filter 'ggml-cpu-*.dll' | Where-Object { $_.Name -match 'skylakex|icelake|sapphirerapids|cannonlake|cooperlake|zen4|cascadelake' })
$avx2Dir = Join-Path $env:RUNNER_TEMP 'brain-avx2'
if (Test-Path -LiteralPath $avx2Dir) { Remove-Item -Recurse -Force -LiteralPath $avx2Dir }
Copy-Item -Recurse -LiteralPath $BinDir -Destination $avx2Dir
foreach ($f in $avx512) { Remove-Item -Force -LiteralPath (Join-Path $avx2Dir $f.Name) }
$candidates = @(
    @{ name = 'as is'; dir = $BinDir; extra = @() },
    @{ name = '--no-mmap'; dir = $BinDir; extra = @('--no-mmap') },
    @{ name = 'AVX2 kernels only'; dir = $avx2Dir; extra = @() },
    @{ name = 'AVX2 kernels only and --no-mmap'; dir = $avx2Dir; extra = @('--no-mmap') }
)
$script:BinDirUsed = $null; $script:ExtraUsed = @(); $report.startAttempts = @()
foreach ($c in $candidates) {
    try { $null = Start-Brain -Bin $c.dir -Thread 2 -Tag 'probe' -Extra $c.extra; Stop-Brain; $report.startAttempts += "$($c.name): started"; $script:BinDirUsed = $c.dir; $script:ExtraUsed = $c.extra; Write-Line "start attempt '$($c.name)': ok"; break }
    catch { Stop-Brain; $report.startAttempts += "$($c.name): failed ($($_.Exception.Message))"; Write-Line "start attempt '$($c.name)': failed" }
}
if ($null -eq $script:BinDirUsed) { $report | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $OutFile -Encoding utf8; Write-Host '::error::llama-server does not start with any of the four ways tried'; exit 1 }
$BinDir = $script:BinDirUsed

# -- speed at several thread counts -------------------------------------------------------------------------------
$report.runs = @()
foreach ($t in $Threads) {
    Write-Line "--- threads $t ---"
    $loadSec = Start-Brain -Bin $BinDir -Thread $t -Tag "t$t" -Extra $script:ExtraUsed
    $row = [ordered]@{ threads = $t; loadSec = $loadSec; kernel = $null }
    $loaded = (Select-String -Path (Join-Path $env:RUNNER_TEMP "brain-t$t.err.log") -Pattern 'ggml-cpu-[a-z0-9_]+\.dll' | Select-Object -First 1)
    if ($loaded) { $row.kernel = $loaded.Matches[0].Value }
    $row.short = Measure-Prompt -Text 'Say hello in five words.'
    Write-Line ("  short: {0} prompt tokens, first token {1} s, {2} tok/s" -f $row.short.promptTokens, $row.short.firstTokenSec, $row.short.generateTokPerSec)
    $p = Get-Process -Id $script:Server.Id
    $row.workingSetMB = [math]::Round($p.WorkingSet64 / 1MB); $row.privateMB = [math]::Round($p.PrivateMemorySize64 / 1MB); $row.peakWorkingSetMB = [math]::Round($p.PeakWorkingSet64 / 1MB)
    Write-Line ("  memory: working set {0} MB, private {1} MB, peak {2} MB" -f $row.workingSetMB, $row.privateMB, $row.peakWorkingSetMB)
    $report.runs += $row
    if ($t -eq $report.machine.cores -or ($t -eq ($Threads | Measure-Object -Maximum).Maximum -and -not $report.chat)) {
        # One plain chat completion and one tool call, with the server that is up.
        try {
        $chat = Invoke-Chat -Body @{ model = $catalog.alias; messages = @(@{ role = 'user'; content = 'Reply with the single word: pong' }); max_tokens = 16; temperature = 0 }
        $report.chat = [ordered]@{ ok = ($chat.choices[0].message.content.Length -gt 0); reply = [string]$chat.choices[0].message.content; finish = $chat.choices[0].finish_reason }
        Write-Line "  chat: ok=$($report.chat.ok) reply='$($report.chat.reply)'"
        $tools = @(@{ type = 'function'; function = @{ name = 'get_weather'; description = 'Get the current weather of a city.'
            parameters = @{ type = 'object'; properties = @{ city = @{ type = 'string'; description = 'City name' } }; required = @('city') } } })
        $call = Invoke-Chat -Body @{ model = $catalog.alias; messages = @(@{ role = 'user'; content = 'What is the weather in Rome right now? Use the tool.' }); tools = $tools; tool_choice = 'auto'; max_tokens = 80; temperature = 0 }
        $tc = $call.choices[0].message.tool_calls
        $toolArgs = $null; try { $toolArgs = ($tc[0].function.arguments | ConvertFrom-Json) } catch { }
        $report.toolCall = [ordered]@{ ok = ($null -ne $tc -and $tc[0].function.name -eq 'get_weather' -and $null -ne $toolArgs -and $toolArgs.city); name = [string]$tc[0].function.name; arguments = [string]$tc[0].function.arguments; finish = $call.choices[0].finish_reason }
        Write-Line "  tool call: ok=$($report.toolCall.ok) name=$($report.toolCall.name) arguments=$($report.toolCall.arguments)"
        } catch { $report.chatError = $_.Exception.Message; Write-Line "  chat or tool call failed: $($_.Exception.Message)" }
    }
    if ($t -eq ($Threads | Measure-Object -Maximum).Maximum -or $t -eq $report.machine.cores) {
        # About 3,000 tokens. The short prompt read at well under 1 token/s on this runner, so this one may not finish: it is given
        # 15 minutes and a timeout is recorded as a result, not an error.
        try {
            $row.long = Measure-Prompt -Text $long -MaxTokens 16 -TimeoutSec 900
            Write-Line ("  3k prompt: {0} prompt tokens, first token {1} s, prompt {2} tok/s" -f $row.long.promptTokens, $row.long.firstTokenSec, $row.long.promptTokPerSec)
        } catch { $row.longError = $_.Exception.Message; Write-Line "  3k prompt: no answer within 15 minutes ($($_.Exception.Message))" }
    }
    Stop-Brain
}

# -- an AVX2-only PC from the same build: take the AVX-512 kernel files away ---------------------------------------
$report.kernelFiles = @(Get-ChildItem -LiteralPath $BinDir -Filter 'ggml-cpu-*.dll' | ForEach-Object { $_.Name })
if ($avx512.Count -gt 0 -and $report.runs.Count -gt 0 -and $report.runs[0].kernel -match 'skylakex|icelake|sapphirerapids|cannonlake|cooperlake|zen4') {
    $t = [int]$report.machine.cores
    Write-Line "--- AVX2-only (AVX-512 kernel files removed), threads $t ---"
    $loadSec = Start-Brain -Bin $avx2Dir -Thread $t -Tag 'avx2' -Extra $script:ExtraUsed
    $row = [ordered]@{ threads = $t; loadSec = $loadSec; kernel = $null }
    $loaded = (Select-String -Path (Join-Path $env:RUNNER_TEMP 'brain-avx2.err.log') -Pattern 'ggml-cpu-[a-z0-9_]+\.dll' | Select-Object -First 1)
    if ($loaded) { $row.kernel = $loaded.Matches[0].Value }
    $row.short = Measure-Prompt -Text 'Say hello in five words.'
    Write-Line ("  short: first token {0} s, {1} tok/s, kernel {2}" -f $row.short.firstTokenSec, $row.short.generateTokPerSec, $row.kernel)
    $report.avx2Only = $row
    Stop-Brain
}

$report | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $OutFile -Encoding utf8
# A summary table for the job page.
$md = New-Object System.Collections.Generic.List[string]
$md.Add("### Local brain on a hosted runner ($Label)")
$md.Add('')
$md.Add("Machine: $($report.machine.cpu), $($report.machine.cores) cores, $($report.machine.logical) logical, $([math]::Round($report.machine.ramBytes / 1GB, 1)) GB. A runner is a floor, not a PC.")
$md.Add('')
$md.Add('| threads | kernel | load s | short: first token s | generate tok/s | 3k prompt: first token s | prompt tok/s | working set MB | private MB | peak MB |')
$md.Add('|---|---|---|---|---|---|---|---|---|---|')
foreach ($r in $report.runs) {
    $lf = if ($r.long) { "$($r.long.firstTokenSec)" } else { '' }; $lp = if ($r.long) { "$($r.long.promptTokPerSec)" } else { '' }
    $md.Add("| $($r.threads) | $($r.kernel) | $($r.loadSec) | $($r.short.firstTokenSec) | $($r.short.generateTokPerSec) | $lf | $lp | $($r.workingSetMB) | $($r.privateMB) | $($r.peakWorkingSetMB) |")
}
if ($report.avx2Only) { $a = $report.avx2Only; $md.Add("| $($a.threads), AVX2 only | $($a.kernel) | $($a.loadSec) | $($a.short.firstTokenSec) | $($a.short.generateTokPerSec) | | | | | |") }
$md.Add('')
$md.Add("Chat completion ok: $($report.chat.ok). Tool call ok: $($report.toolCall.ok) ($($report.toolCall.name) $($report.toolCall.arguments)).")
Add-Content -Path $env:GITHUB_STEP_SUMMARY -Value ($md -join "`n") -Encoding utf8
if (-not ($report.chat.ok -and $report.toolCall.ok)) { Write-Host '::error::the chat completion or the tool call failed'; exit 1 }
