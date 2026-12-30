# D294: the Windows launcher, end to end, on a hosted runner. Run by the job "launcher end to end" of
# .github/workflows/windows-native-suite.yml, in PowerShell 7. The LAUNCHER itself runs in Windows PowerShell 5.1
# (powershell.exe), the way a person's PC runs it.
#
# What it does: setup; the checks of an access list and of a secret that never leaks; a refusal for a busy port;
# start; the server, the app, /api/capabilities and the setup page's words about computers; one member turn through
# agent-freeduet with a stand-in claude.exe (fake-claude.ps1: no login exists in CI); pairing; memory; stop; and
# that nothing of ours is left. Then a second start and stop, and the refusal of a data folder that somebody else can
# read. Every check is a line in the job summary; the script exits 1 when one fails.
#
# A command that leaves background processes is never piped here: the launcher's output goes to files (the daemons
# would hold a pipe open for as long as they live; section 12 of docs/design/windows-native.md).
param(
  [Parameter(Mandatory)][string]$PostgresBin,
  [Parameter(Mandatory)][string]$PgVectorDir,
  [Parameter(Mandatory)][string]$Python,
  [Parameter(Mandatory)][string]$Bun,
  [Parameter(Mandatory)][string]$Claude,
  [Parameter(Mandatory)][string]$FakeRecords,
  [Parameter(Mandatory)][string]$OutDir,
  [switch]$SkipBrain,
  [switch]$SkipComputers
)
$ErrorActionPreference = 'Continue'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$openbot = Join-Path $repo 'openbot'
$launcher = Join-Path $openbot 'scripts\windows\freeduet.ps1'
. (Join-Path $openbot 'scripts\windows\FreeDuet.Lib.ps1')
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$dataDir = Join-Path $env:LOCALAPPDATA 'FreeDuet'   # the default, on purpose: decision 10 is checked on it
$configPath = Join-Path $OutDir 'tools.json'
@{
  postgresBin = $PostgresBin; pgvectorDir = $PgVectorDir; bun = $Bun; python = $Python; claude = $Claude
  computers = 'off'  # the first phases are the ones of D294 (no computer); the browser-only phase asks for -Computers auto
  agentPort = 4330   # not the default 4230, so a hardcoded default shows (the server's router base)
} | ConvertTo-Json | ForEach-Object { [System.IO.File]::WriteAllText($configPath, $_, (New-Object System.Text.UTF8Encoding($false))) }

$script:Results = New-Object System.Collections.ArrayList
$script:Numbers = New-Object System.Collections.ArrayList
function Check {
  param([string]$Name, [scriptblock]$Test)
  $ok = $false
  $detail = ''
  try { $got = & $Test; $ok = [bool]$got; if ($got -is [string]) { $detail = $got } } catch { $detail = $_.Exception.Message }
  Write-Host ("{0} {1} {2}" -f ($(if ($ok) { 'PASS' } else { 'FAIL' }), $Name, $detail))
  [void]$script:Results.Add([pscustomobject]@{ Name = $Name; Ok = $ok; Detail = $detail })
}
function Number { param([string]$Name, [string]$Value) Write-Host "NUMBER $Name = $Value"; [void]$script:Numbers.Add("$Name = $Value") }
function Quote([string]$s) { if ($s -match '[\s"]') { return '"' + ($s -replace '"', '\"') + '"' } return $s }

function Invoke-Launcher {
  # powershell.exe 5.1, output to files, never a pipe. Returns @{ Code; Output; Seconds }.
  param([string[]]$Arguments, [int]$TimeoutSeconds = 420)
  $stem = Join-Path $OutDir ('launcher-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
  $list = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', (Quote $launcher)) + @($Arguments | ForEach-Object { Quote $_ })
  $clock = [System.Diagnostics.Stopwatch]::StartNew()
  $p = Start-Process -FilePath (Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe') -ArgumentList $list `
    -RedirectStandardOutput "$stem.out" -RedirectStandardError "$stem.err" -PassThru -WindowStyle Hidden
  $null = $p.Handle
  if (-not $p.WaitForExit($TimeoutSeconds * 1000)) { try { $p.Kill() } catch { } ; Write-Host "::error::the launcher did not finish in $TimeoutSeconds s: $($Arguments -join ' ')" }
  $clock.Stop()
  $text = ((Get-Content -LiteralPath "$stem.out" -Raw -ErrorAction SilentlyContinue) + (Get-Content -LiteralPath "$stem.err" -Raw -ErrorAction SilentlyContinue))
  Write-Host "--- launcher $($Arguments -join ' ') (exit $($p.ExitCode), $([math]::Round($clock.Elapsed.TotalSeconds, 1)) s)"
  Write-Host $text
  return @{ Code = $p.ExitCode; Output = "$text"; Seconds = $clock.Elapsed.TotalSeconds }
}

function Get-Tree {
  # Every process below the given ids, from one read of the process table. A child counts only when it started after
  # its parent: Windows keeps the parent id of a process whose parent is gone and gives the id to a new process, and
  # without the check one such id made the whole of Windows count as FreeDuet (28 December 2026).
  param([int[]]$Roots)
  $all = @(Get-CimInstance Win32_Process)
  $started = @{}
  foreach ($p in $all) { if ($null -ne $p.CreationDate) { $started[[int]$p.ProcessId] = $p.CreationDate.ToFileTimeUtc() } }
  $found = New-Object System.Collections.Generic.HashSet[int]
  $queue = New-Object System.Collections.Queue
  foreach ($r in $Roots) { if ($r -gt 0) { [void]$found.Add($r); $queue.Enqueue($r) } }
  while ($queue.Count -gt 0) {
    $id = $queue.Dequeue()
    if (-not $started.ContainsKey([int]$id)) { continue }
    foreach ($child in ($all | Where-Object { $_.ParentProcessId -eq $id })) {
      $childId = [int]$child.ProcessId
      if ($started.ContainsKey($childId) -and $started[$childId] -ge $started[[int]$id] -and $found.Add($childId)) { $queue.Enqueue($childId) }
    }
  }
  return @($found)
}

function Get-Stamps {
  # The start time of each process: Windows gives a freed id to a new process, so an id alone does not say it is the same one.
  param([int[]]$Ids)
  $stamps = @{}
  foreach ($p in (Get-CimInstance Win32_Process | Where-Object { $Ids -contains [int]$_.ProcessId })) { $stamps[[int]$p.ProcessId] = [string]$p.CreationDate.Ticks }
  return $stamps
}

function Get-Left {
  # The processes of $Stamps that still run (same id and same start time), each named in the log.
  param([hashtable]$Stamps)
  $left = @(Get-CimInstance Win32_Process | Where-Object { $Stamps.ContainsKey([int]$_.ProcessId) -and ($Stamps[[int]$_.ProcessId] -eq [string]$_.CreationDate.Ticks) })
  foreach ($p in $left) { Write-Host "  still running: $($p.Name) (pid $($p.ProcessId), parent $($p.ParentProcessId), started $($p.CreationDate.ToString('HH:mm:ss')))" }
  return $left
}

function Get-Memory {
  param([int[]]$Ids)
  $ps = @($Ids | ForEach-Object { Get-Process -Id $_ -ErrorAction SilentlyContinue })
  return @{ Count = $ps.Count
    WorkingMb = [math]::Round((($ps | Measure-Object -Property WorkingSet64 -Sum).Sum) / 1MB)
    PrivateMb = [math]::Round((($ps | Measure-Object -Property PrivateMemorySize64 -Sum).Sum) / 1MB) }
}
function Get-UsedMb { $o = Get-CimInstance Win32_OperatingSystem; return [math]::Round(($o.TotalVisibleMemorySize - $o.FreePhysicalMemory) / 1KB) }

# --- the runner ---------------------------------------------------------------------------------------------------
$principal = [Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
Write-Host "user: $env:USERNAME; elevated: $($principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)); PowerShell $($PSVersionTable.PSVersion); data folder: $dataDir"
Write-Host '--- the access list of the default %LOCALAPPDATA%, before anything is made'
icacls $env:LOCALAPPDATA
# Other software adds entries to %LOCALAPPDATA% on real PCs (a sandbox's local group, an AppContainer capability), and
# they are inherited by the data folder. So the access-list fallback is the normal path on many PCs, and this job
# takes it on purpose: a group is granted on the parent first, as it was on a real PC on 3 December 2026.
$grantParent = icacls $env:LOCALAPPDATA /grant '*S-1-5-32-545:(OI)(CI)(RX)' 2>&1
Write-Host $grantParent
$parentAcl = Invoke-AclCheck -Bun $Bun -OpenbotRoot $openbot -Mode 'folder' -Path $env:LOCALAPPDATA
Check 'premise: the parent folder now holds an inherited entry for other users, so the data folder would not pass as inherited' { -not $parentAcl.Ok }
if (Test-Path -LiteralPath $dataDir) { Write-Host "::error::$dataDir exists before setup"; exit 1 }

# --- a busy port is refused, and nothing is stopped ----------------------------------------------------------------
$holder = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, 0)
$holder.Start()
$busyPort = ([System.Net.IPEndPoint]$holder.LocalEndpoint).Port
try {
  $r = Invoke-Launcher -Arguments @('setup', '-Config', $configPath, '-PostgresPort', "$busyPort")
  Check 'setup refuses a busy port with a sentence that names it' { ($r.Code -eq 1) -and ($r.Output -like "*Port $busyPort (the database) is already in use*") -and ($r.Output -like '*-PostgresPort*') }
  Check 'the refused setup made no data folder' { -not (Test-Path -LiteralPath $dataDir) }
  Check 'the holder of the port is still holding it' { -not (Test-PortFree -Port $busyPort) }
} finally { $holder.Stop() }

# --- setup ----------------------------------------------------------------------------------------------------------
$r = Invoke-Launcher -Arguments @('setup', '-Config', $configPath, '-Language', 'it') -TimeoutSeconds 600
Number 'setup seconds' ([math]::Round($r.Seconds, 1))
Check 'setup finished' { $r.Code -eq 0 }
if ($r.Code -ne 0) { Write-Host '::error::setup failed, nothing more can be checked'; }
$envPath = Join-Path $dataDir 'freeduet.env'
$map = Read-EnvFile -Path $envPath
Check 'the settings file always says FREEDUET_INTELLIGENCE=off' { $map['FREEDUET_INTELLIGENCE'] -eq 'off' }
Check 'every secret start.sh makes (that this version uses) is in the settings file' { (@(Get-SecretNames | Where-Object { -not $map[$_] }).Count -eq 0) -and ((Get-SecretNames) -contains 'SUPERVISOR_TOKEN') }
$secretValues = @(Get-SecretNames | ForEach-Object { $map[$_] } | Where-Object { $_ -and $_.Length -ge 16 })
Check 'setup printed no secret' { -not ($secretValues | Where-Object { $r.Output.Contains($_) }) }
Write-Host '--- the access lists, as the rule of the backup reads them'
$acl = Invoke-AclCheck -Bun $Bun -OpenbotRoot $openbot -Mode 'folder' -Path $dataDir
Write-Host $acl.Output
Check 'the data folder is owner-only after setup (the fallback protected it and removed what it inherited)' { $acl.Ok }
$aclText = (icacls $dataDir) -join "`n"
Check 'the data folder holds no inherited entry and no entry for Users' { ($aclText -notmatch '\(I\)') -and ($aclText -notmatch 'BUILTIN\\Users') }
$aclEnv = Invoke-AclCheck -Bun $Bun -OpenbotRoot $openbot -Mode 'strict' -Path $envPath
Write-Host $aclEnv.Output
Check 'the settings file is owner-only, protected, with no inherited entry (the strict rule)' { $aclEnv.Ok }
icacls $dataDir
foreach ($sub in 'postgres\data\PG_VERSION', 'logs') {
  $item = Join-Path $dataDir $sub
  if (Test-Path -LiteralPath $item) { $a = Invoke-AclCheck -Bun $Bun -OpenbotRoot $openbot -Mode 'file' -Path $item; Write-Host "$sub : $($a.Output)"; Check "what is made inside inherits: $sub" { $a.Ok } }
}
Check 'a second setup changes no secret' {
  $before = (Get-Content -LiteralPath $envPath -Raw)
  $again = Invoke-Launcher -Arguments @('setup', '-Config', $configPath) -TimeoutSeconds 600
  ($again.Code -eq 0) -and ((Get-Content -LiteralPath $envPath -Raw) -eq $before)
}
$map = Read-EnvFile -Path $envPath

Check 'status before start says down and exits 1' { (Invoke-Launcher -Arguments @('status', '-Config', $configPath)).Code -eq 1 }

# --- the first start --------------------------------------------------------------------------------------------------
function Test-Running([string]$When, [string]$Cfg = $configPath) {
  $usedBefore = Get-UsedMb
  $r = Invoke-Launcher -Arguments @('start', '-Config', $Cfg) -TimeoutSeconds 420
  Number "$When start seconds (the launcher's own wall clock, Postgres and migrations included)" ([math]::Round($r.Seconds, 1))
  Check "$When start finished" { $r.Code -eq 0 }
  Check "$When start printed no secret" { -not ($secretValues | Where-Object { $r.Output.Contains($_) }) }
  return $usedBefore
}
$usedBefore = Test-Running 'first'
$state = Read-State -Path (Join-Path $dataDir 'run\state.json')
$server = "http://127.0.0.1:$($state.ports.server)"
$agentUrl = "http://127.0.0.1:$($state.ports.agent)"
Start-Sleep -Seconds 15

$serverLog = Get-Content -LiteralPath (Join-Path $dataDir 'logs\server.err.log') -Raw -ErrorAction SilentlyContinue
Check "the server's own model calls go to the configured agent port ($($state.ports.agent)), not to 4230" { ($serverLog -like "*localhost:$($state.ports.agent)/v1*") -and ($serverLog -notlike '*localhost:4230*') }
Check 'the server answers /health with 200' { (Get-Http -Url "$server/health").Code -eq 200 }
Check 'the app is served: / is the built index.html' { $a = Get-Http -Url "$server/"; ($a.Code -eq 200) -and ($a.Body -like '*<title>FreeDuet</title>*') }
$caps = Get-Http -Url "$server/api/capabilities"
Write-Host "capabilities: $($caps.Body)"
Check '/api/capabilities says computers: false' { ($caps.Code -eq 200) -and (($caps.Body | ConvertFrom-Json).computers -eq $false) }
Check '/api/capabilities returns personLanguage it (setup -Language it; kept by the second setup)' { ($caps.Code -eq 200) -and (($caps.Body | ConvertFrom-Json).personLanguage -eq 'it') }
$cookie = @{ Cookie = "freeduet_install_$($state.ports.server)=$($map['FREEDUET_INSTALL_SECRET'])" }
$setup = Get-Http -Url "$server/api/openduet/setup" -Headers $cookie
Check 'the setup page says in words that this version has no computer for the team' { ($setup.Code -eq 200) -and ($setup.Body -like '*This version of FreeDuet has no computer for the team yet*') }
$noCookie = Get-Http -Url "$server/api/openduet/setup"
Check 'a request without the installation secret is refused' { $noCookie.Code -in 401, 403 }
Check 'the server reaches agent-freeduet with its token (the Engines route answers)' { $e = Get-Http -Url "$server/api/freeduet/engines" -Headers $cookie; Write-Host "engines: $($e.Code) $($e.Body.Substring(0, [math]::Min(200, $e.Body.Length)))"; $e.Code -eq 200 }
Check 'agent-freeduet answers /health' { (Get-Http -Url "$agentUrl/health").Code -eq 200 }
Check 'agent-freeduet refuses a run without the server token' { (Get-Http -Url "$agentUrl/" -Method 'POST' -Body '{}').Code -eq 401 }

# --- one member turn, through agent-freeduet, with the stand-in claude.exe -------------------------------------------
$body = @{
  threadId = 'e2e-thread'; runId = 'e2e-run'; state = @{}
  messages = @(@{ id = 'standing-role:freeduet'; role = 'system'; content = 'You are Iris, Chief of Staff.' }, @{ id = 'u1'; role = 'user'; content = 'Say hello.' })
  tools = @(); context = @()
  forwardedProps = @{ openbotBotId = 'freeduet'; openbotDeploymentTools = @(); openbotRun = 'e2e-assertion' }
} | ConvertTo-Json -Depth 6
$turn = Get-Http -Url "$agentUrl/" -Method 'POST' -Body $body -Headers @{ 'x-openbot-agent-token' = $map['MANAGED_AGENT_TOKEN']; 'x-freeduet-learning-key' = $map['FREEDUET_LEARNING_KEY'] } -TimeoutSeconds 90
Write-Host "turn: HTTP $($turn.Code); $($turn.Body.Length) bytes"
Write-Host ($turn.Body.Substring(0, [math]::Min(1500, $turn.Body.Length)))
$said = -join @(foreach ($frame in ($turn.Body -split "`n`n")) { if ($frame.StartsWith('data: ')) { $event = $frame.Substring(6) | ConvertFrom-Json; if ($event.type -eq 'TEXT_MESSAGE_CONTENT') { $event.delta } } })
Write-Host "the member said: $said"
Check 'a member turn answers with the stand-in engine''s words, and the run finishes' { ($turn.Code -eq 200) -and ($said -eq 'Hello from the fake engine.') -and ($turn.Body -like '*RUN_FINISHED*') }
$record = Get-ChildItem -LiteralPath $FakeRecords -Filter 'run-*.json' -ErrorAction SilentlyContinue | Select-Object -First 1
Check 'the stand-in was started as the lock-down starts the CLI (--tools "", strict MCP config, no persistence)' {
  $rec = Get-Content -LiteralPath $record.FullName -Raw | ConvertFrom-Json
  $argv = @($rec.argv)
  Write-Host "argv: $($argv -join ' | ')"
  ($argv -contains '--tools') -and ($argv -contains '--strict-mcp-config') -and ($argv -contains '--no-session-persistence') -and ($argv -contains '--disable-slash-commands')
}
Check 'the CLI''s environment holds no secret name of ours and no ANTHROPIC_ name' {
  $rec = Get-Content -LiteralPath $record.FullName -Raw | ConvertFrom-Json
  $names = @($rec.env | ForEach-Object { $_.ToUpperInvariant() })
  Write-Host "env names: $($names -join ' ')"
  $bad = @($names | Where-Object { $_ -in 'DATABASE_URL', 'KEY_ENCRYPTION_KEY', 'MANAGED_AGENT_TOKEN', 'AGENT_TOOL_TOKEN', 'FREEDUET_LOCAL_KEY', 'FREEDUET_LEARNING_KEY', 'FREEDUET_INSTALL_SECRET', 'WORKER_SHARED_SECRET', 'POSTGRES_PASSWORD' -or $_.StartsWith('ANTHROPIC_') })
  ($bad.Count -eq 0) -and ($names -contains 'CLAUDE_CONFIG_DIR') -and ($names -contains 'PYTHONUTF8') -and ($names -contains 'SYSTEMROOT')
}

Check 'pairing: open gives a link of the right shape' { $o = Invoke-Launcher -Arguments @('open', '-Config', $configPath, '-NoBrowser'); ($o.Code -eq 0) -and ($o.Output -match 'http://localhost:\d+/api/pair\?token=[A-Za-z0-9_-]+') }

# --- memory at idle, parts and whole -----------------------------------------------------------------------------------
$state = Read-State -Path (Join-Path $dataDir 'run\state.json')
$pmPid = 0
$pidFile = Join-Path $dataDir 'postgres\data\postmaster.pid'
if (Test-Path -LiteralPath $pidFile) { $pmPid = [int](Get-Content -LiteralPath $pidFile -TotalCount 1) }
$parts = [ordered]@{ server = @(Get-Tree @([int]$state.server.pid)); worker = @(Get-Tree @([int]$state.worker.pid)); agent = @(Get-Tree @([int]$state.agent.pid)); postgres = @(Get-Tree @($pmPid)) }
foreach ($name in $parts.Keys) { $m = Get-Memory $parts[$name]; Number "idle memory, $name ($($m.Count) process(es))" "working set $($m.WorkingMb) MB, private $($m.PrivateMb) MB" }
Number 'idle memory, the whole machine, more than before start' "$((Get-UsedMb) - $usedBefore) MB"
$statusRun = Invoke-Launcher -Arguments @('status', '-Config', $configPath)
Check 'status says every part runs and says there is no computer' { ($statusRun.Code -eq 0) -and ($statusRun.Output -like '*computers*none*') }
Check 'status asks the CLI and says it is signed in (the stand-in prints the signed-in answer), within its time limit' { ($statusRun.Seconds -lt 40) -and ($statusRun.Output -match 'claude +signed in') }
# The stand-in answers `auth status` from probe.json when there is one: signed out, as the real CLI does when it has no
# login (exit 1, loggedIn false). status must then say NOT signed in. The file is removed again at once, so the
# service's own probe is what it was for the member turn.
$probeFile = Join-Path $FakeRecords 'probe.json'
[System.IO.File]::WriteAllText($probeFile, '{"auth": {"fixture": "auth_status_signed_out.json"}}', (New-Object System.Text.UTF8Encoding($false)))
try { $outRun = Invoke-Launcher -Arguments @('status', '-Config', $configPath) } finally { Remove-Item -LiteralPath $probeFile -Force -ErrorAction SilentlyContinue }
Check 'status says NOT signed in when the CLI says loggedIn false, and prints no other detail of what the CLI answered' { ($outRun.Output -match 'claude +NOT signed in') -and ($outRun.Output -notlike '*configDirectory*') -and ($outRun.Output -notlike '*authMethod*') }

# --- stop, and nothing of ours is left -------------------------------------------------------------------------------------
$before = @($parts.Values | ForEach-Object { $_ }) | Sort-Object -Unique
Number 'processes of ours before stop (the three parts, what they started, Postgres)' "$($before.Count)"
$stop = Invoke-Launcher -Arguments @('stop')
Number 'stop seconds' ([math]::Round($stop.Seconds, 1))
Check 'stop finished' { $stop.Code -eq 0 }
Start-Sleep -Seconds 2
$left = @($before | Where-Object { Get-Process -Id $_ -ErrorAction SilentlyContinue })
Number 'processes of ours left after stop' "$($left.Count)"
Check 'no process of ours is left after stop' { if ($left.Count -gt 0) { "left: $(($left | ForEach-Object { (Get-Process -Id $_ -ErrorAction SilentlyContinue).ProcessName }) -join ' ')" } else { $true } }
Check 'Postgres is stopped (pg_isready fails, postmaster.pid is gone)' { $null = & (Join-Path $PostgresBin 'pg_isready.exe') -h 127.0.0.1 -p $state.ports.postgres; ($LASTEXITCODE -ne 0) -and (-not (Test-Path -LiteralPath $pidFile)) }
Check 'the three ports are free again' { (Test-PortFree -Port $state.ports.server) -and (Test-PortFree -Port $state.ports.agent) -and (Test-PortFree -Port $state.ports.postgres) }
Check 'status after stop exits 1' { (Invoke-Launcher -Arguments @('status', '-Config', $configPath)).Code -eq 1 }
Check 'the state file is gone' { -not (Test-Path -LiteralPath (Join-Path $dataDir 'run\state.json')) }
$logText = (Get-ChildItem -LiteralPath (Join-Path $dataDir 'logs') -File | ForEach-Object { Get-Content -LiteralPath $_.FullName -Raw -ErrorAction SilentlyContinue }) -join "`n"
Check 'no secret is in any log the launcher or its children wrote' { -not ($secretValues | Where-Object { $logText.Contains($_) }) }

# --- a second start and stop: a restart works from a clean state -----------------------------------------------------------
$null = Test-Running 'second'
Check 'the second start answers /health' { (Get-Http -Url "$server/health").Code -eq 200 }
$stop2 = Invoke-Launcher -Arguments @('stop')
Check 'the second stop finished' { $stop2.Code -eq 0 }


# --- the local brain (D298): a stand-in llama-server.exe and a stand-in model, no download of 6 GB --------------------------
if (-not $SkipBrain) {
  $fakeDir = Join-Path $OutDir 'fake-llama'
  & (Join-Path $PSScriptRoot 'fake-llama.ps1') -Bun $Bun -OutDir $fakeDir
  $sumsPin = (Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $fakeDir 'SHA256SUMS.txt')).Hash.ToLower()
  $modelDir = Join-Path $OutDir 'fake-model'
  New-Item -ItemType Directory -Force -Path $modelDir | Out-Null
  $bytes = New-Object byte[] (3MB + 12345); (New-Object System.Random 42).NextBytes($bytes)
  [System.IO.File]::WriteAllBytes((Join-Path $modelDir 'fake.gguf'), $bytes)
  $modelSha = (Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $modelDir 'fake.gguf')).Hash.ToLower()
  $filePort = 18765
  $fileLog = Join-Path $OutDir 'file-server.log'
  $catalog = @{ name = 'fake'; alias = 'fake-brain'; file = 'fake.gguf'; url = "http://127.0.0.1:$filePort/fake.gguf"; sha256 = $modelSha; size = $bytes.Length }
  $catalogPath = Join-Path $OutDir 'brain-catalog.json'
  $badPath = Join-Path $OutDir 'brain-catalog-bad.json'
  $noBom = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText($catalogPath, ($catalog | ConvertTo-Json), $noBom)
  $bad = $catalog.Clone(); $bad.sha256 = ('0' * 64)
  [System.IO.File]::WriteAllText($badPath, ($bad | ConvertTo-Json), $noBom)
  # The tiny model that the load test uses before the big download.
  $probeBytes = New-Object byte[] 2048; (New-Object System.Random 7).NextBytes($probeBytes)
  [System.IO.File]::WriteAllBytes((Join-Path $modelDir 'probe.gguf'), $probeBytes)
  $probeSha = (Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $modelDir 'probe.gguf')).Hash.ToLower()
  $probePath = Join-Path $OutDir 'brain-probe-catalog.json'
  [System.IO.File]::WriteAllText($probePath, (@{ name = 'probe'; alias = 'probe'; file = 'probe.gguf'; url = "http://127.0.0.1:$filePort/probe.gguf"; sha256 = $probeSha; size = $probeBytes.Length } | ConvertTo-Json), $noBom)
  $brainConfig = Join-Path $OutDir 'tools-brain.json'
  $cfg = Get-Content -Raw -LiteralPath $configPath | ConvertFrom-Json
  $cfg | Add-Member -NotePropertyName llamaServer -NotePropertyValue (Join-Path $fakeDir 'llama-server.exe')
  $cfg | Add-Member -NotePropertyName llamaServerSha256 -NotePropertyValue $sumsPin
  $cfg | Add-Member -NotePropertyName brainCatalog -NotePropertyValue $catalogPath
  $cfg | Add-Member -NotePropertyName brainPort -NotePropertyValue 8190
  $cfg | Add-Member -NotePropertyName brainProbeCatalog -NotePropertyValue $probePath
  [System.IO.File]::WriteAllText($brainConfig, ($cfg | ConvertTo-Json), $noBom)
  $fileServer = Start-Process -FilePath $Bun -ArgumentList @((Quote (Join-Path $fakeDir 'file-server.ts')), (Quote $modelDir), "$filePort", (Quote $fileLog)) -PassThru -WindowStyle Hidden
  $null = $fileServer.Handle
  Start-Sleep -Seconds 2
  $brainData = Join-Path $dataDir 'brain'
  try {
    $st = Invoke-Launcher -Arguments @('brain', 'status', '-Config', $brainConfig)
    Check 'brain status, before anything: exit 0, says off, and nothing is running on the brain port' { ($st.Code -eq 0) -and ($st.Output -match 'brain\s+off') -and (Test-PortFree -Port 8190) }
    $stNoExe = Invoke-Launcher -Arguments @('brain', 'status', '-Config', $configPath)
    Check 'the brain is not offered when there is no llama-server.exe to run it with, and is offered when there is one' { ($stNoExe.Code -eq 0) -and ($stNoExe.Output -notlike '*available for this PC*') -and ($st.Output -like '*available for this PC*') }
    $badRun = Invoke-Launcher -Arguments @('brain', 'install', '-Config', $brainConfig, '-BrainCatalog', $badPath)
    Check 'brain install with a wrong SHA-256 is refused, and the file and its .part are removed' { ($badRun.Code -eq 1) -and ($badRun.Output -like '*does not match its pinned SHA-256*') -and (@(Get-ChildItem -LiteralPath $brainData -Filter 'fake.gguf*' -ErrorAction SilentlyContinue).Count -eq 0) }
    # A partial file of 1 MB: the install must resume with a Range request, not start again.
    # Download hardening: a redirect to plain http elsewhere, a 206 at the wrong byte, a size that is not the pinned one.
    $redir = $catalog.Clone(); $redir.url = "http://127.0.0.1:$filePort/redirect-http"
    $redirPath = Join-Path $OutDir 'brain-catalog-redirect.json'; [System.IO.File]::WriteAllText($redirPath, ($redir | ConvertTo-Json), $noBom)
    $redirRun = Invoke-Launcher -Arguments @('brain', 'install', '-Config', $brainConfig, '-BrainCatalog', $redirPath)
    Check 'brain install refuses a redirect to plain http on another address, and keeps nothing' { ($redirRun.Code -eq 1) -and ($redirRun.Output -like '*redirected*not https*') -and (@(Get-ChildItem -LiteralPath $brainData -Filter 'fake.gguf*' -ErrorAction SilentlyContinue).Count -eq 0) }
    New-Item -ItemType Directory -Force -Path $brainData | Out-Null
    [System.IO.File]::WriteAllBytes((Join-Path $brainData 'fake.gguf.part'), [byte[]]$bytes[0..(1MB - 1)])
    $wr = $catalog.Clone(); $wr.url = "http://127.0.0.1:$filePort/wrong-range/fake.gguf"
    $wrPath = Join-Path $OutDir 'brain-catalog-wrongrange.json'; [System.IO.File]::WriteAllText($wrPath, ($wr | ConvertTo-Json), $noBom)
    $wrRun = Invoke-Launcher -Arguments @('brain', 'install', '-Config', $brainConfig, '-BrainCatalog', $wrPath)
    Check 'brain install refuses a 206 that starts at the wrong byte and removes the partial file' { ($wrRun.Code -eq 1) -and ($wrRun.Output -like '*range that is not the one asked for*') -and (@(Get-ChildItem -LiteralPath $brainData -Filter 'fake.gguf*' -ErrorAction SilentlyContinue).Count -eq 0) }
    $small = $catalog.Clone(); $small.size = $bytes.Length - 100
    $smallPath = Join-Path $OutDir 'brain-catalog-small.json'; [System.IO.File]::WriteAllText($smallPath, ($small | ConvertTo-Json), $noBom)
    $smallRun = Invoke-Launcher -Arguments @('brain', 'install', '-Config', $brainConfig, '-BrainCatalog', $smallPath)
    Check 'brain install refuses a file larger than the pinned size and keeps nothing' { ($smallRun.Code -eq 1) -and ($smallRun.Output -like '*not the pinned*') -and (@(Get-ChildItem -LiteralPath $brainData -Filter 'fake.gguf*' -ErrorAction SilentlyContinue).Count -eq 0) }
    $partBytes = [byte[]]$bytes[0..(1MB - 1)]
    $chunked = $catalog.Clone(); $chunked.url = "http://127.0.0.1:$filePort/oversize/fake.gguf"
    $chunkedPath = Join-Path $OutDir 'brain-catalog-oversize.json'; [System.IO.File]::WriteAllText($chunkedPath, ($chunked | ConvertTo-Json), $noBom)
    $chunkRun = Invoke-Launcher -Arguments @('brain', 'install', '-Config', $brainConfig, '-BrainCatalog', $chunkedPath)
    Check 'brain install refuses a body longer than the pinned size sent with no Content-Length, and leaves no file' { ($chunkRun.Code -eq 1) -and ($chunkRun.Output -like '*more than the pinned*') -and (@(Get-ChildItem -LiteralPath $brainData -Filter 'fake.gguf*' -ErrorAction SilentlyContinue).Count -eq 0) }
    $a416 = $catalog.Clone(); $a416.url = "http://127.0.0.1:$filePort/always416/fake.gguf"
    $a416Path = Join-Path $OutDir 'brain-catalog-always416.json'; [System.IO.File]::WriteAllText($a416Path, ($a416 | ConvertTo-Json), $noBom)
    [System.IO.File]::WriteAllBytes((Join-Path $brainData 'fake.gguf.part'), $partBytes)
    $a416Run = Invoke-Launcher -Arguments @('brain', 'install', '-Config', $brainConfig, '-BrainCatalog', $a416Path)
    Check 'brain install, on a 416 that comes again after starting from zero, refuses and leaves no file' { ($a416Run.Code -eq 1) -and ($a416Run.Output -like '*HTTP 416*') -and (@(Get-ChildItem -LiteralPath $brainData -Filter 'fake.gguf*' -ErrorAction SilentlyContinue).Count -eq 0) }
    $o416 = $catalog.Clone(); $o416.url = "http://127.0.0.1:$filePort/416-once/fake.gguf"
    $o416Path = Join-Path $OutDir 'brain-catalog-416once.json'; [System.IO.File]::WriteAllText($o416Path, ($o416 | ConvertTo-Json), $noBom)
    [System.IO.File]::WriteAllBytes((Join-Path $brainData 'fake.gguf.part'), $partBytes)
    $o416Run = Invoke-Launcher -Arguments @('brain', 'install', '-Config', $brainConfig, '-BrainCatalog', $o416Path)
    Check 'brain install, on a 416 for the resume, starts again from zero and ends with the checked file' { ($o416Run.Code -eq 0) -and ((Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $brainData 'fake.gguf')).Hash.ToLower() -eq $modelSha) -and -not (Test-Path -LiteralPath (Join-Path $brainData 'fake.gguf.part')) }
    # Put the folder back as it was before the checks that follow (they expect a fresh install).
    Remove-Item -LiteralPath (Join-Path $brainData 'fake.gguf'), (Join-Path $brainData 'brain.json') -Force -ErrorAction SilentlyContinue
    # The load test: a program that dies at model load stops the install BEFORE the big download.
    $crash = Join-Path $fakeDir 'crash.txt'
    [System.IO.File]::WriteAllText($crash, 'x')
    $crashRun = Invoke-Launcher -Arguments @('brain', 'install', '-Config', $brainConfig)
    Remove-Item -LiteralPath $crash -Force
    Check 'brain install stops at the model-load test when llama-server.exe dies, and downloads nothing' { ($crashRun.Code -eq 1) -and ($crashRun.Output -like '*cannot load a model*Nothing was downloaded*') -and (@(Get-ChildItem -LiteralPath $brainData -Filter 'fake.gguf*' -ErrorAction SilentlyContinue).Count -eq 0) }
    $planted = Join-Path $fakeDir 'planted.dll'
    [System.IO.File]::WriteAllBytes($planted, [byte[]](1, 2, 3))
    $plantedRun = Invoke-Launcher -Arguments @('brain', 'probe', '-Config', $brainConfig)
    Remove-Item -LiteralPath $planted -Force
    Check 'brain probe refuses a pinned program with a DLL that SHA256SUMS.txt does not list, and runs nothing' { ($plantedRun.Code -eq 1) -and ($plantedRun.Output -like '*planted.dll*') }
    $probeRun = Invoke-Launcher -Arguments @('brain', 'probe', '-Config', $brainConfig)
    Check 'brain probe loads the test model with the program and says so, and warns that the test model is from the person''s own catalogue' { ($probeRun.Code -eq 0) -and ($probeRun.Output -like '*The test passed*') -and ($probeRun.Output -like '*brainProbeCatalog*') }
    [System.IO.File]::WriteAllBytes((Join-Path $brainData 'fake.gguf.part'), [byte[]]$bytes[0..(1MB - 1)])
    Remove-Item -LiteralPath $fileLog -Force -ErrorAction SilentlyContinue
    $inst = Invoke-Launcher -Arguments @('brain', 'install', '-Config', $brainConfig)
    Check 'brain install (this runner has 16 GB, so it is offered) resumes a partial download and checks the SHA-256' { ($inst.Code -eq 0) -and ((Get-Content -Raw -LiteralPath $fileLog) -like "*range=bytes=$(1MB)-*") -and ((Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $brainData 'fake.gguf')).Hash.ToLower() -eq $modelSha) -and -not (Test-Path -LiteralPath (Join-Path $brainData 'fake.gguf.part')) }
    $onStopped = Invoke-Launcher -Arguments @('brain', 'on', '-Config', $brainConfig)
    Check 'brain on while FreeDuet is stopped says it starts with FreeDuet' { ($onStopped.Code -eq 0) -and ($onStopped.Output -like '*next start*') }
    $null = Test-Running 'brain on' $brainConfig
    $fakeArgsFile = Join-Path $fakeDir 'args.txt'
    $answered = $false
    for ($i = 0; $i -lt 40; $i++) { if ((Get-Http -Url 'http://127.0.0.1:8190/health').Code -eq 200) { $answered = $true; break }; Start-Sleep -Seconds 1 }
    Check 'the brain answers /health on its own port after start' { $answered }
    $cores = Get-PhysicalCoreCount
    $argsText = (Get-Content -Raw -LiteralPath $fakeArgsFile) -replace "`r", ''
    Check 'the brain is started on 127.0.0.1 only, with the physical core count as threads, no web page, the model from <data>\brain' { ($argsText -match "(?m)^--host\n127\.0\.0\.1$") -and ($argsText -match "(?m)^-t\n$cores$") -and ($argsText -match "(?m)^--port\n8190$") -and ($argsText -like '*--no-webui*') -and ($argsText -like "*$brainData*fake.gguf*") }
    Check 'the brain listens on loopback and on no other address' { $l = @(Get-NetTCPConnection -LocalPort 8190 -State Listen -ErrorAction SilentlyContinue); ($l.Count -ge 1) -and (@($l | Where-Object { $_.LocalAddress -notin '127.0.0.1' }).Count -eq 0) }
    $envNames = (Get-Content -Raw -LiteralPath (Join-Path $fakeDir 'env.txt')) -split "`r?`n"
    Check 'the brain was given no secret and no database address' { -not ($envNames | Where-Object { $_ -match 'TOKEN|SECRET|KEY|PASSWORD|DATABASE_URL|ANTHROPIC|^POSTGRES' }) }
    $mapNow = Read-EnvFile -Path $envPath
    $panel = Get-Http -Url "http://127.0.0.1:$($state.ports.agent)/engines/panel" -Headers @{ 'x-openbot-agent-token' = $mapNow['MANAGED_AGENT_TOKEN']; 'x-freeduet-learning-key' = $mapNow['FREEDUET_LEARNING_KEY'] }
    $card = @(($panel.Body | ConvertFrom-Json).providers | Where-Object { $_.id -eq 'llamacpp' })[0]
    Check 'the llamacpp card is on and points at the brain, through the agent''s own route' { $card.enabled -and ($card.baseUrl -eq 'http://127.0.0.1:8190/v1') -and ($card.model -eq 'fake-brain') }
    $stB = Invoke-Launcher -Arguments @('status', '-Config', $brainConfig)
    Check 'status says the brain is on and answering, with port, model hash and memory, and exits 0' { ($stB.Code -eq 0) -and ($stB.Output -match 'brain\s+running\s+on, port 8190, fake-brain \(sha256 [0-9a-f]{12}') -and ($stB.Output -like '*/health 200 (answering)*') -and ($stB.Output -like '*memory*') }
    $offLive = Invoke-Launcher -Arguments @('brain', 'off', '-Config', $brainConfig)
    Start-Sleep -Seconds 2
    $panel = Get-Http -Url "http://127.0.0.1:$($state.ports.agent)/engines/panel" -Headers @{ 'x-openbot-agent-token' = $mapNow['MANAGED_AGENT_TOKEN']; 'x-freeduet-learning-key' = $mapNow['FREEDUET_LEARNING_KEY'] }
    $card = @(($panel.Body | ConvertFrom-Json).providers | Where-Object { $_.id -eq 'llamacpp' })[0]
    Check 'brain off while running stops the brain, switches the card off, and keeps the model on disk' { ($offLive.Code -eq 0) -and (Test-PortFree -Port 8190) -and (-not $card.enabled) -and (Test-Path -LiteralPath (Join-Path $brainData 'fake.gguf')) }
    $onLive = Invoke-Launcher -Arguments @('brain', 'on', '-Config', $brainConfig)
    Check 'brain on while running starts it and connects the card at once' { ($onLive.Code -eq 0) -and ($onLive.Output -like '*connected*') }
    $stopB = Invoke-Launcher -Arguments @('stop')
    Start-Sleep -Seconds 2
    Check 'stop ends the brain too, and its port is free' { ($stopB.Code -eq 0) -and (Test-PortFree -Port 8190) }
    # Another program holds the brain's port before start: the brain is not started and the card is not connected.
    $null = Invoke-Launcher -Arguments @('brain', 'on', '-Config', $brainConfig)
    $holder = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, 8190)
    $holder.Start()
    try {
      $held = Invoke-Launcher -Arguments @('start', '-Config', $brainConfig) -TimeoutSeconds 420
      $stHeld = Read-State -Path (Join-Path $dataDir 'run\state.json')
      $mapHeld = Read-EnvFile -Path $envPath
      $panelHeld = Get-Http -Url "http://127.0.0.1:$($stHeld.ports.agent)/engines/panel" -Headers @{ 'x-openbot-agent-token' = $mapHeld['MANAGED_AGENT_TOKEN']; 'x-freeduet-learning-key' = $mapHeld['FREEDUET_LEARNING_KEY'] }
      $cardHeld = @(($panelHeld.Body | ConvertFrom-Json).providers | Where-Object { $_.id -eq 'llamacpp' })[0]
      Check 'with the brain port held by another program, start says the brain was not started, FreeDuet goes on, and the card is not connected' { ($held.Code -eq 0) -and ($held.Output -like '*brain: not started*') -and ($null -eq $stHeld.brain) -and (-not $cardHeld.enabled) -and $holder.Server.IsBound }
    } finally { $holder.Stop() }
    $null = Invoke-Launcher -Arguments @('stop')
    # With the brain off the launcher is what it was: start must not run it and the card is left alone.
    $null = Invoke-Launcher -Arguments @('brain', 'off', '-Config', $brainConfig)
    $null = Test-Running 'brain off again' $brainConfig
    Check 'with the brain off, start runs nothing on the brain port' { Test-PortFree -Port 8190 }
    $null = Invoke-Launcher -Arguments @('stop')
  } finally {
    if ($null -ne $fileServer -and -not $fileServer.HasExited) { Stop-Process -Id $fileServer.Id -Force -ErrorAction SilentlyContinue }
  }
}

# --- the members' browser-only computers (D310) -------------------------------------------------------------------------------
# What runs: the real supervisor (bun supervisor/src/native.ts, started by the launcher), a real member's computer
# (agent-computer, local Chrome, headless) and the runner's own Chrome. Nothing is faked. The runner has internet, so one
# page is read through the filter proxy; the metadata address and a private address must be refused by the same proxy.
if (-not $SkipComputers) {
  $cpkg = Join-Path $openbot 'agent-computer\node_modules\playwright\package.json'
  Check 'premise: the packages of agent-computer are installed (the workflow does it) and Chrome is on the runner' { (Test-Path -LiteralPath $cpkg) -and (Test-ChromeInstalled) }
  $cstart = Invoke-Launcher -Arguments @('start', '-Config', $configPath, '-Computers', 'auto') -TimeoutSeconds 420
  Check 'start with computers auto finishes and says browser-only computers start on demand' { ($cstart.Code -eq 0) -and ($cstart.Output -like '*computers: browser-only, in Google Chrome, started on demand*') }
  $cstate = Read-State -Path (Join-Path $dataDir 'run\state.json')
  $cserver = "http://127.0.0.1:$($cstate.ports.server)"
  $csup = "http://127.0.0.1:$($cstate.ports.computers)"
  $cmap = Read-EnvFile -Path $envPath
  $auth = @{ Authorization = "Bearer $($cmap['SUPERVISOR_TOKEN'])" }
  $ccookie = @{ Cookie = "freeduet_install_$($cstate.ports.server)=$($cmap['FREEDUET_INSTALL_SECRET'])" }
  Start-Sleep -Seconds 10
  $ccaps = Get-Http -Url "$cserver/api/capabilities"
  Write-Host "capabilities: $($ccaps.Body)"
  Check '/api/capabilities says computers: true and computerKind: browser-only' { $j = $ccaps.Body | ConvertFrom-Json; ($ccaps.Code -eq 200) -and ($j.computers -eq $true) -and ($j.computerKind -eq 'browser-only') }
  $csetup = Get-Http -Url "$cserver/api/openduet/setup" -Headers $ccookie
  Write-Host "setup page (computer row): $(([regex]::Matches([string]$csetup.Body, '.{0,200}[Cc]omputer.{0,300}') | Select-Object -First 3 | ForEach-Object { $_.Value }) -join ' ... ')"
  Check 'the setup page''s computer row is ready (nothing running yet is idle, which reads ready), names browser-only computers with no shell, and no longer says there is no computer' {
    $row = $null
    if ($csetup.Code -eq 200) { $row = @(($csetup.Body | ConvertFrom-Json).checklist.rows | Where-Object { $_.id -eq 'computer' })[0] }
    ($null -ne $row) -and ($row.status -eq 'ready') -and ($row.detail -like '*browser-only computers*') -and ($row.detail -like '*no shell*') -and ($csetup.Body -notlike '*has no computer for the team yet*')
  }
  Check 'the supervisor refuses a caller without its secret' { (Get-Http -Url "$csup/computers").Code -eq 401 }
  $listed = Get-Http -Url "$csup/computers" -Headers $auth
  Check 'nothing runs at start: no member has a computer and there is no chrome.exe below the supervisor' { ($listed.Code -eq 200) -and (@(($listed.Body | ConvertFrom-Json).computers).Count -eq 0) -and (@(Get-Tree @([int]$cstate.computers.pid) | ForEach-Object { Get-Process -Id $_ -ErrorAction SilentlyContinue } | Where-Object { $_.ProcessName -eq 'chrome' }).Count -eq 0) }
  $cstatus = Invoke-Launcher -Arguments @('status', '-Config', $configPath)
  Check 'status says the computers are browser-only, started on demand, none running, no shell' { ($cstatus.Code -eq 0) -and ($cstatus.Output -match 'computers +running +browser-only \(Google Chrome\), started on demand') -and ($cstatus.Output -like '*0 member computer(s) running*') -and ($cstatus.Output -like '*no shell*') }

  $ens = Get-Http -Url "$csup/computers/writer/ensure" -Method 'POST' -Headers $auth -TimeoutSeconds 90
  Write-Host "ensure: HTTP $($ens.Code) (the token is not printed)"
  $comp = $null
  if ($ens.Code -eq 200) { $comp = $ens.Body | ConvertFrom-Json }
  Check 'the first call starts the member''s computer: loopback address of its own, its own token' { ($ens.Code -eq 200) -and ($comp.url -match '^http://127\.0\.0\.1:\d+$') -and ($comp.token.Length -eq 64) -and ($comp.token -ne $cmap['SUPERVISOR_TOKEN']) }
  $ens2 = Get-Http -Url "$csup/computers/writer/ensure" -Method 'POST' -Headers $auth -TimeoutSeconds 90
  Check 'the second call finds the same computer (one process, the same port)' { ($ens2.Code -eq 200) -and ((($ens2.Body | ConvertFrom-Json).port) -eq $comp.port) }
  $chead = @{ 'x-openbot-computer-token' = $comp.token; 'x-openbot-bot-id' = 'writer' }
  Check 'the computer is the local Chrome in headless mode' { $h = Get-Http -Url "$($comp.url)/health"; $j = $h.Body | ConvertFrom-Json; ($h.Code -eq 200) -and ($j.browserBackend -eq 'local-chrome') -and ($j.browserChannel -eq 'chrome') -and ($j.browserMode -eq 'headless') }
  Check 'the computer refuses a call that carries another member''s token' { (Get-Http -Url "$($comp.url)/exec" -Method 'POST' -Body '{"command":"echo x"}' -Headers @{ 'x-openbot-computer-token' = ('0' * 64); 'x-openbot-bot-id' = 'writer' }).Code -eq 401 }
  $exec = Get-Http -Url "$($comp.url)/exec" -Method 'POST' -Body '{"command":"echo x"}' -Headers $chead
  Check 'the computer has no shell: /exec is refused with the sentence that says so' { ($exec.Code -eq 403) -and ($exec.Body -like '*no shell*') }
  $pol = Get-Http -Url "$($comp.url)/egress-policy" -Method 'PUT' -Body '{"policy":{"mode":"allow_all","rules":[]}}' -Headers $chead
  Check 'the policy the server would push is accepted and the filter is up' { ($pol.Code -eq 200) -and ($pol.Body -like '*"filtering":true*') }
  $nav = Get-Http -Url "$($comp.url)/navigate" -Method 'POST' -Body '{"url":"https://example.com/"}' -Headers $chead -TimeoutSeconds 90
  Write-Host "navigate: HTTP $($nav.Code) $($nav.Body.Substring(0, [math]::Min(300, $nav.Body.Length)))"
  Check 'one browse through the proxy: https://example.com/ is read by the headless Chrome' { ($nav.Code -eq 200) -and ($nav.Body -like '*Example Domain*') }
  $meta = Get-Http -Url "$($comp.url)/navigate" -Method 'POST' -Body '{"url":"http://169.254.169.254/latest/meta-data/"}' -Headers $chead -TimeoutSeconds 90
  Write-Host "metadata: HTTP $($meta.Code) $($meta.Body.Substring(0, [math]::Min(300, $meta.Body.Length)))"
  # The refusal comes back as the page's text with HTTP 200 (the filter answers the browser with a 403 and a reason; the computer reads that page), so the check is the filter's own sentence, not the status.
  Check 'a metadata address is refused by the computer''s filter, with its sentence, and nothing of the address was read' { ($meta.Code -eq 200) -and ($meta.Body -like '*is a cloud metadata or link-local address, which no Bot may reach*') }
  $priv = Get-Http -Url "$($comp.url)/navigate" -Method 'POST' -Body '{"url":"http://10.255.255.1/"}' -Headers $chead -TimeoutSeconds 90
  Write-Host "private: HTTP $($priv.Code) $($priv.Body.Substring(0, [math]::Min(300, $priv.Body.Length)))"
  Check 'a private address is refused by the computer''s filter with the home-network switch off, naming the setting' { ($priv.Code -eq 200) -and ($priv.Body -like '*is a private network address*') -and ($priv.Body -like '*Home and office network access*') }
  # The browser's own loopback is the person's PC here: the FreeDuet server itself answers on it. The filter must judge it too
  # (Chrome skips a proxy for loopback unless told "<-loopback>", which the computer pins).
  $loop = Get-Http -Url "$($comp.url)/navigate" -Method 'POST' -Body ('{"url":"' + $cserver + '/health"}') -Headers $chead -TimeoutSeconds 90
  Write-Host "loopback: HTTP $($loop.Code) $($loop.Body.Substring(0, [math]::Min(300, $loop.Body.Length)))"
  Check 'the person''s own loopback (the FreeDuet server on its port) is refused by the computer''s filter, and its answer was not read' { ($loop.Code -eq 200) -and ($loop.Body -like '*is a loopback address*') -and ($loop.Body -notlike '*"status":"ok"*') -and ($loop.Body -notlike '*"status": "ok"*') }
  $profileDir = Join-Path $dataDir 'computers\profiles\writer'
  Check 'the member has a profile folder of its own inside the data folder' { Test-Path -LiteralPath $profileDir }

  $tree = @(Get-Tree @([int]$cstate.computers.pid))
  $chromes = @($tree | ForEach-Object { Get-Process -Id $_ -ErrorAction SilentlyContinue } | Where-Object { $_.ProcessName -eq 'chrome' })
  Number 'processes below the supervisor with one member browsing (supervisor, computer, Chrome and its helpers)' "$($tree.Count)"
  Check 'the browser runs below the supervisor (so the job object holds it)' { $chromes.Count -ge 1 }
  # The job object, tried: the supervisor is ended abruptly (no stop, no clean-up code runs), and everything below it must go
  # with it, because the job was made with kill-on-close and the supervisor held the only handle.
  Stop-Process -Id ([int]$cstate.computers.pid) -Force
  Start-Sleep -Seconds 5
  $alive = @($tree | Where-Object { $_ -ne [int]$cstate.computers.pid } | Where-Object { Get-Process -Id $_ -ErrorAction SilentlyContinue })
  Number 'processes of the tree left 5 s after the supervisor was killed (job object)' "$($alive.Count)"
  Check 'killing the supervisor ends the member''s computer and its Chrome with it (job object, kill on close)' { if ($alive.Count -gt 0) { "left: $(($alive | ForEach-Object { (Get-Process -Id $_ -ErrorAction SilentlyContinue).ProcessName }) -join ' ')" } else { $true } }
  $cstop = Invoke-Launcher -Arguments @('stop')
  Check 'stop after that finishes and says the supervisor stopped' { $cstop.Code -eq 0 }
  Check 'the computers'' port and the others are free, and no chrome.exe of ours is left' { (Test-PortFree -Port $cstate.ports.computers) -and (Test-PortFree -Port $cstate.ports.server) -and (@($chromes | Where-Object { Get-Process -Id $_.Id -ErrorAction SilentlyContinue }).Count -eq 0) }

  # And a normal stop with a computer running: the launcher ends the tree it recorded.
  $cstart2 = Invoke-Launcher -Arguments @('start', '-Config', $configPath, '-Computers', 'auto') -TimeoutSeconds 420
  $cstate2 = Read-State -Path (Join-Path $dataDir 'run\state.json')
  $cmap2 = Read-EnvFile -Path $envPath
  $ensB = Get-Http -Url "http://127.0.0.1:$($cstate2.ports.computers)/computers/writer/ensure" -Method 'POST' -Headers @{ Authorization = "Bearer $($cmap2['SUPERVISOR_TOKEN'])" } -TimeoutSeconds 90
  $compB = $null
  if ($ensB.Code -eq 200) { $compB = $ensB.Body | ConvertFrom-Json }
  $headB = @{ 'x-openbot-computer-token' = $compB.token; 'x-openbot-bot-id' = 'writer' }
  $null = Get-Http -Url "$($compB.url)/egress-policy" -Method 'PUT' -Body '{"policy":{"mode":"allow_all","rules":[]}}' -Headers $headB
  $null = Get-Http -Url "$($compB.url)/navigate" -Method 'POST' -Body '{"url":"https://example.com/"}' -Headers $headB -TimeoutSeconds 90
  $treeB = @(Get-Tree @([int]$cstate2.computers.pid))
  Number 'processes below the supervisor before a normal stop' "$($treeB.Count)"
  $stampsB = Get-Stamps $treeB
  $stopB2 = Invoke-Launcher -Arguments @('stop')
  Start-Sleep -Seconds 3
  $leftB = @(Get-Left $stampsB)
  Check 'stop with a computer running leaves no process of the tree behind' { ($stopB2.Code -eq 0) -and ($leftB.Count -eq 0) }
  $clogs = (Get-ChildItem -LiteralPath (Join-Path $dataDir 'logs'), (Join-Path $dataDir 'computers\logs') -File -ErrorAction SilentlyContinue | ForEach-Object { Get-Content -LiteralPath $_.FullName -Raw -ErrorAction SilentlyContinue }) -join "`n"
  Check 'no secret, and no computer token, is in any log of the supervisor or of a computer' { -not (@($cmap['SUPERVISOR_TOKEN'], $comp.token, $compB.token) | Where-Object { $_ -and $clogs.Contains($_) }) }

  # --- D314: with Chrome hidden from discovery, the computers use Microsoft Edge, with the same refusals --------------------
  # Chrome's folder is renamed for the length of this phase (the launcher and Playwright both look in the standard folders only),
  # and put back in the finally block. The runner has Edge (it is part of Windows).
  $hidden = @()
  try {
    foreach ($exe in (Get-ChromeCandidates)) {
      $appDir = Split-Path -Parent $exe
      if (Test-Path -LiteralPath $exe -PathType Leaf) { $to = "$appDir.d314hidden"; Rename-Item -LiteralPath $appDir -NewName (Split-Path -Leaf $to); $hidden += @{ From = $appDir; To = $to } }
    }
    Check 'D314 premise: Chrome is hidden from discovery and Edge is on the runner' { (-not (Test-ChromeInstalled)) -and (Test-EdgeInstalled) -and ((Get-LocalBrowser) -eq 'msedge') }
    $estart = Invoke-Launcher -Arguments @('start', '-Config', $configPath, '-Computers', 'auto') -TimeoutSeconds 420
    Check 'D314 start with no Chrome says the computers run in Microsoft Edge' { ($estart.Code -eq 0) -and ($estart.Output -like '*computers: browser-only, in Microsoft Edge, started on demand*') }
    $estatus = Invoke-Launcher -Arguments @('status', '-Config', $configPath)
    Check 'D314 status names the browser: Microsoft Edge' { ($estatus.Code -eq 0) -and ($estatus.Output -match 'computers +running +browser-only \(Microsoft Edge\)') }
    $estate = Read-State -Path (Join-Path $dataDir 'run\state.json')
    $emap = Read-EnvFile -Path $envPath
    $eens = Get-Http -Url "http://127.0.0.1:$($estate.ports.computers)/computers/writer/ensure" -Method 'POST' -Headers @{ Authorization = "Bearer $($emap['SUPERVISOR_TOKEN'])" } -TimeoutSeconds 90
    $ecomp = $null
    if ($eens.Code -eq 200) { $ecomp = $eens.Body | ConvertFrom-Json }
    $ehead = @{ 'x-openbot-computer-token' = $ecomp.token; 'x-openbot-bot-id' = 'writer' }
    Check 'D314 the computer is the local browser in headless mode, on the msedge channel, with no shell' { $h = Get-Http -Url "$($ecomp.url)/health"; $j = $h.Body | ConvertFrom-Json; $x = Get-Http -Url "$($ecomp.url)/exec" -Method 'POST' -Body '{"command":"echo x"}' -Headers $ehead; ($h.Code -eq 200) -and ($j.browserBackend -eq 'local-chrome') -and ($j.browserChannel -eq 'msedge') -and ($j.browserMode -eq 'headless') -and ($x.Code -eq 403) }
    $null = Get-Http -Url "$($ecomp.url)/egress-policy" -Method 'PUT' -Body '{"policy":{"mode":"allow_all","rules":[]}}' -Headers $ehead
    $enav = Get-Http -Url "$($ecomp.url)/navigate" -Method 'POST' -Body '{"url":"https://example.com/"}' -Headers $ehead -TimeoutSeconds 90
    Check 'D314 one browse through the proxy: https://example.com/ is read by the headless Edge' { ($enav.Code -eq 200) -and ($enav.Body -like '*Example Domain*') }
    $emeta = Get-Http -Url "$($ecomp.url)/navigate" -Method 'POST' -Body '{"url":"http://169.254.169.254/latest/meta-data/"}' -Headers $ehead -TimeoutSeconds 90
    Check 'D314 Edge: a metadata address is refused by the filter' { ($emeta.Code -eq 200) -and ($emeta.Body -like '*is a cloud metadata or link-local address, which no Bot may reach*') }
    $epriv = Get-Http -Url "$($ecomp.url)/navigate" -Method 'POST' -Body '{"url":"http://10.255.255.1/"}' -Headers $ehead -TimeoutSeconds 90
    Check 'D314 Edge: a private address is refused by the filter, naming the setting' { ($epriv.Code -eq 200) -and ($epriv.Body -like '*is a private network address*') -and ($epriv.Body -like '*Home and office network access*') }
    $eloop = Get-Http -Url "$($ecomp.url)/navigate" -Method 'POST' -Body ('{"url":"http://127.0.0.1:' + $estate.ports.server + '/health"}') -Headers $ehead -TimeoutSeconds 90
    Check 'D314 Edge: the person''s own loopback is refused by the filter and its answer was not read' { ($eloop.Code -eq 200) -and ($eloop.Body -like '*is a loopback address*') -and ($eloop.Body -notlike '*"status":"ok"*') -and ($eloop.Body -notlike '*"status": "ok"*') }
    Check 'D314 Edge: the member has a profile folder of its own inside the data folder' { (Test-Path -LiteralPath (Join-Path $dataDir 'computers\profiles\writer')) }
    $etree = @(Get-Tree @([int]$estate.computers.pid))
    $edges = @($etree | ForEach-Object { Get-Process -Id $_ -ErrorAction SilentlyContinue } | Where-Object { $_.ProcessName -eq 'msedge' })
    Check 'D314 the browser that runs below the supervisor is msedge' { $edges.Count -ge 1 }
    $estamps = Get-Stamps $etree
    $estop = Invoke-Launcher -Arguments @('stop')
    Start-Sleep -Seconds 3
    $eleft = @(Get-Left $estamps)
    Check 'D314 stop with an Edge computer running leaves no process of the tree behind' { ($estop.Code -eq 0) -and ($estamps.Count -ge 1) -and ($eleft.Count -eq 0) }
  } finally {
    foreach ($h in $hidden) { Rename-Item -LiteralPath $h.To -NewName (Split-Path -Leaf $h.From) -ErrorAction Continue }
  }
}

# --- a data folder that somebody else can read is refused ------------------------------------------------------------------
$g = icacls $dataDir /grant '*S-1-5-32-545:(OI)(CI)R' 2>&1
$refused = Invoke-Launcher -Arguments @('start', '-Config', $configPath)
Check 'start refuses a data folder that other users can read, with a sentence' { ($refused.Code -eq 1) -and ($refused.Output -like '*can be read by somebody besides you*') }
Check 'the refused start started nothing and left no state' { -not (Test-Path -LiteralPath (Join-Path $dataDir 'run\state.json')) }
icacls $dataDir /remove '*S-1-5-32-545' | Out-Null
icacls $env:LOCALAPPDATA /remove '*S-1-5-32-545' | Out-Null

# --- the report -----------------------------------------------------------------------------------------------------------
$failed = @($script:Results | Where-Object { -not $_.Ok })
$lines = @('## launcher end to end (D294)', '', "$(@($script:Results).Count) checks, $($failed.Count) failed.", '', '| Check | Result |', '|---|---|')
foreach ($c in $script:Results) { $lines += "| $($c.Name) | $(if ($c.Ok) { 'pass' } else { 'FAIL ' + ($c.Detail -replace '\|', '/') }) |" }
$lines += ''; $lines += '### Numbers'; $lines += ''
foreach ($n in $script:Numbers) { $lines += "- $n" }
$lines += ''; $lines += '### Access list of the data folder (icacls)'; $lines += ''; $lines += '```'
$lines += @(icacls $dataDir)
$lines += '```'
if ($env:GITHUB_STEP_SUMMARY) { $lines -join "`n" | Add-Content -Path $env:GITHUB_STEP_SUMMARY -Encoding utf8 }
if ($failed.Count -gt 0) { Write-Host "::error::$($failed.Count) launcher check(s) failed"; exit 1 }
Write-Host 'all launcher checks passed'
