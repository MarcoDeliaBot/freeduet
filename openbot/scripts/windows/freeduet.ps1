<#
.SYNOPSIS
  FreeDuet on Windows with no Docker, no WSL and no Ubuntu: set it up once, then start, stop and look at it.

.DESCRIPTION
  D294, docs/design/windows-native.md, section 15. Commands:

    setup   The first run. Makes the data folder and checks that it is yours alone, makes the secrets and writes the
            settings file, makes a Postgres cluster, starts it, runs the migrations, stops it again.
    start   Starts Postgres, runs the migrations, starts the server (it serves the app), the worker and
            agent-freeduet, and waits until each answers.
    stop    Ends the server, the worker and agent-freeduet (and everything below each of them), then stops Postgres
            with pg_ctl stop -m fast. Needs no parameters: it reads what start recorded.
    status  Says what each part is doing. Exit 0 when all of them run, 1 when one does not.
    open    Opens the app in your browser, paired with this installation (the link is good once, for two minutes).
    login   Runs claude.exe in this console with CLAUDE_CONFIG_DIR set to <data>\claude, FreeDuet's own folder, so you
            sign in with the CLI's own flow (type /login there). The CLI writes its login in that folder; this
            launcher never reads, copies or prints anything in it, and never opens your own %USERPROFILE%\.claude.
            `status` asks the CLI itself (claude auth status) whether it is signed in, and says only yes or no.

    brain   The local brain (D298, D312): a model on this PC, reached over loopback only. 32 GB of RAM or more: LFM2.5-24B-A2B
            (14.5 GB); 16 to 31 GB: Bonsai-2-27B (5.9 GB); below 16 GB: none. -BrainModel lfm|bonsai chooses for you.
              brain status    off or on, port, model and its hash, memory
              brain install   downloads the pinned model (resumable, SHA-256 checked) to <data>\brain
              brain verify    checks the model file's SHA-256 again
              brain on / off  turns it on (start runs it as one more recorded part and connects the llamacpp card) or off
              -Force          installs on a PC with less RAM than the model asks for (your own choice); -LlamaServer (Bonsai), -LlamaServerMainline (LFM2.5), -BrainModel, -BrainPort, -BrainThreads

  The members' computers (D310, first slice): BROWSER-ONLY. When Google Chrome (or, with no Chrome, Microsoft Edge, D314)
  is installed and the packages of
  agent-computer are (bun install in openbot\agent-computer), `start` also starts a small supervisor on loopback
  (port 4300). It starts a member's computer only when a tool call needs it (the member's own Chrome, headless, in a
  profile folder of the member's own, behind the filter proxy, in a Windows job object) and stops it after 15
  minutes without use. There is NO shell in it, and no file isolation from you: the browser runs as you. With no Chrome and no Edge,
  or no packages, or `-Computers off`, members have no computer and the app says so. `status` says which.

  The tools are given as parameters or read from one JSON config file (-Config), whose keys are dataDir,
  postgresBin, pgvectorDir, bun, python, claude, appDist, serverPort, postgresPort, agentPort, computers (auto or off),
  computersPort. A parameter wins over
  the file. Packaging them into an installer is a later phase.

.EXAMPLE
  .\freeduet.ps1 setup -Config .\tools.json
  .\freeduet.ps1 start -Config .\tools.json
  .\freeduet.ps1 status
  .\freeduet.ps1 stop

  With the Docker version of FreeDuet running on the same PC (it holds 3001, 5432 and 4230):
  .\freeduet.ps1 setup -Config .\tools.json -ServerPort 3101 -PostgresPort 5532 -AgentPort 4330
#>
[CmdletBinding()]
param(
    [Parameter(Position = 0)][ValidateSet('setup', 'start', 'stop', 'status', 'open', 'login', 'brain')][string]$Command = 'status',
    [Parameter(Position = 1)][string]$Action,
    [string]$Config,
    [string]$DataDir,
    [string]$PostgresBin,
    [string]$PgVectorDir,
    [string]$Bun,
    [string]$Python,
    [string]$Claude,
    [string]$AppDist,
    [int]$ServerPort,
    [int]$PostgresPort,
    [int]$AgentPort,
    [string]$Computers,
    [int]$ComputersPort,
    [string]$Language,
    [string]$LlamaServer,
    [string]$LlamaServerMainline,
    [string]$BrainModel,
    [string]$BrainCatalog,
    [int]$BrainPort,
    [int]$BrainThreads,
    [switch]$Force,
    [switch]$BuildApp,
    [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'FreeDuet.Lib.ps1')

function Say { param([string]$Text, [string]$Color = 'Gray') Write-Host $Text -ForegroundColor $Color }

function Find-Tool {
    # A tool the person gave, else the first one on the search path. Never guesses a folder.
    param([string]$Given, [string]$Name, [bool]$Required, [string]$Hint)
    if ($Given) {
        if (-not (Test-Path -LiteralPath $Given -PathType Leaf)) { throw "$Name was given as '$Given', which is not a file." }
        return (Resolve-Path -LiteralPath $Given).Path
    }
    $found = Get-Command $Name -ErrorAction SilentlyContinue | Where-Object { $_.CommandType -eq 'Application' } | Select-Object -First 1
    if ($null -ne $found) { return $found.Source }
    if ($Required) { throw "$Name was not found. $Hint" }
    return $null
}

function Get-Context {
    $openbotRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
    $cfg = Read-ConfigFile -Path $Config
    $data = [string](Resolve-Setting $DataDir $cfg 'dataDir' (Get-DefaultDataDir))
    $envPath = Join-Path $data 'freeduet.env'
    $map = Read-EnvFile -Path $envPath
    $appDist = [string](Resolve-Setting $AppDist $cfg 'appDist' (Join-Path $openbotRoot 'app\dist'))
    $context = [pscustomobject]@{
        OpenbotRoot  = $openbotRoot
        Cfg          = $cfg
        DataDir      = $data
        EnvPath      = $envPath
        EnvMap       = $map
        TempDir      = (Join-Path $data 'tmp')
        LogDir       = (Join-Path $data 'logs')
        RunDir       = (Join-Path $data 'run')
        StatePath    = (Join-Path $data 'run\state.json')
        PgData       = (Join-Path $data 'postgres\data')
        AppDist      = $appDist
        BrainDir     = (Join-Path $data 'brain')
        BrainState   = (Join-Path $data 'brain\brain.json')
        BrainPort    = $null
        ServerPort   = (Resolve-Port $ServerPort $cfg 'serverPort' $map['SERVER_PORT'] $script:DefaultPorts.Server)
        PostgresPort = (Resolve-Port $PostgresPort $cfg 'postgresPort' $map['POSTGRES_PORT'] $script:DefaultPorts.Postgres)
        AgentPort    = (Resolve-Port $AgentPort $cfg 'agentPort' $map['FREEDUET_PORT'] $script:DefaultPorts.Agent)
        ComputersPort = (Resolve-Port $ComputersPort $cfg 'computersPort' $map['COMPUTERS_PORT'] $script:DefaultPorts.Computers)
    }
    $stored = Read-BrainState -Path $context.BrainState
    $storedPort = $null
    if ($null -ne $stored) { $storedPort = $stored.port }
    $context.BrainPort = (Resolve-Port $BrainPort $cfg 'brainPort' $storedPort $script:BrainDefaultPort)
    return $context
}

function Get-Settings {
    # The context plus the tools, which only setup and start need.
    param($Context)
    $postgresBin = [string](Resolve-Setting $PostgresBin $Context.Cfg 'postgresBin' $null)
    if (-not $postgresBin) { throw 'Give the folder of the Postgres programs (the one that holds initdb.exe and pg_ctl.exe) with -PostgresBin or the config file.' }
    foreach ($tool in 'initdb.exe', 'pg_ctl.exe', 'pg_isready.exe', 'psql.exe', 'createdb.exe') {
        if (-not (Test-Path -LiteralPath (Join-Path $postgresBin $tool))) { throw "'$postgresBin' has no $tool. It must be the bin folder of a Postgres 17." }
    }
    $bun = Find-Tool -Given ([string](Resolve-Setting $Bun $Context.Cfg 'bun' $null)) -Name 'bun' -Required $true -Hint 'Give it with -Bun or the config file (Bun 1.4.3).'
    $python = Find-Tool -Given ([string](Resolve-Setting $Python $Context.Cfg 'python' $null)) -Name 'python' -Required $true -Hint 'Give it with -Python or the config file (Python 3.12 or newer, with the packages of requirements-windows.txt).'
    $claude = Find-Tool -Given ([string](Resolve-Setting $Claude $Context.Cfg 'claude' $null)) -Name 'claude' -Required $false -Hint ''
    $computerDir = Join-Path $Context.OpenbotRoot 'agent-computer'
    $plan = Get-ComputersPlan -Mode ([string](Resolve-Setting $Computers $Context.Cfg 'computers' 'auto')) -ChromeFound (Test-ChromeInstalled) -EdgeFound (Test-EdgeInstalled) `
        -PackagesFound (Test-Path -LiteralPath (Join-Path $computerDir 'node_modules\playwright\package.json')) -ComputerDir $computerDir
    return [pscustomobject]@{
        OpenbotRoot  = $Context.OpenbotRoot
        DataDir      = $Context.DataDir
        TempDir      = $Context.TempDir
        AppDist      = $Context.AppDist
        ServerPort   = $Context.ServerPort
        PostgresPort = $Context.PostgresPort
        AgentPort    = $Context.AgentPort
        ComputersPort = $Context.ComputersPort
        Computers    = $plan
        PostgresBin  = $postgresBin
        PgVectorDir  = [string](Resolve-Setting $PgVectorDir $Context.Cfg 'pgvectorDir' $null)
        Bun          = $bun
        Python       = $python
        Claude       = $claude
    }
}

function Assert-Sources {
    param($Settings)
    foreach ($relative in 'server\src\production-entry.ts', 'server\scripts\migrate.ts', 'worker\src\index.ts', 'agent-freeduet\freeduet\app.py', 'supervisor\src\native.ts', 'agent-computer\src\index.ts', 'examples\freeduet\agents.yaml', 'scripts\windows\acl-check.ts') {
        if (-not (Test-Path -LiteralPath (Join-Path $Settings.OpenbotRoot $relative))) {
            throw "'$($Settings.OpenbotRoot)' is not a FreeDuet 'openbot' folder: $relative is missing."
        }
    }
}

function Assert-Python {
    # Python 3.12 or newer (design document, section 14.1: mkdtemp is owner-only from 3.12 on Windows) and the
    # packages agent-freeduet imports, so a missing one is said here and not as a crash of the service.
    param($Settings)
    $version = Invoke-Tool -Exe $Settings.Python -ArgumentList @('-c', 'import sys; sys.exit(0 if sys.version_info >= (3, 12) else 3)')
    if ($version.Code -eq 3) { throw "'$($Settings.Python)' is older than Python 3.12, which FreeDuet needs on Windows." }
    if ($version.Code -ne 0) { throw "'$($Settings.Python)' could not run: $($version.Output)" }
    $packages = Invoke-Tool -Exe $Settings.Python -ArgumentList @('-c', 'import fastapi, uvicorn, httpx, yaml, websockets, tzdata')
    if ($packages.Code -ne 0) { throw "That Python lacks packages the members' service needs (install requirements-windows.txt with pip --require-hashes): $($packages.Output)" }
}

function Assert-AppBuilt {
    param($Settings)
    if (Test-Path -LiteralPath (Join-Path $Settings.AppDist 'index.html')) { return }
    if (-not $BuildApp) {
        throw "The app is not built ('$($Settings.AppDist)\index.html is missing'). Build it once with -BuildApp, or give -AppDist the folder of a build."
    }
    Say 'Building the app (a few minutes the first time)...'
    $tenant = Join-Path $Settings.OpenbotRoot 'examples\freeduet'
    $built = Invoke-Tool -Exe $Settings.Bun -ArgumentList @('--no-env-file', 'scripts/generate-app-config.ts') -Environment @{ TENANT_PACKAGE_DIR = $tenant } -WorkingDirectory $Settings.OpenbotRoot
    if ($built.Code -ne 0) { throw "The app's branded config could not be made: $($built.Output)" }
    $built = Invoke-Tool -Exe $Settings.Bun -ArgumentList @('run', '--cwd', 'app', 'build') -Environment @{ TENANT_PACKAGE_DIR = $tenant } -WorkingDirectory $Settings.OpenbotRoot
    if ($built.Code -ne 0) { throw "The app did not build: $($built.Output)" }
    if (-not (Test-Path -LiteralPath (Join-Path $Settings.AppDist 'index.html'))) { throw "The build finished but '$($Settings.AppDist)\index.html' is missing." }
}

function New-Folder { param([string]$Path) if (-not (Test-Path -LiteralPath $Path)) { New-Item -ItemType Directory -Force -Path $Path | Out-Null } }

function Assert-DataFolderPrivate {
    # Decision 10: the data folder is the person's alone. $MayFix is true only at setup, for a folder setup just made.
    param($Settings, [bool]$MayFix)
    $check = Invoke-AclCheck -Bun $Settings.Bun -OpenbotRoot $Settings.OpenbotRoot -Mode 'folder' -Path $Settings.DataDir
    if ($check.Ok) { Say "  data folder: $($check.Output)"; return }
    if ($MayFix) {
        Say "  data folder: $($check.Output) -- restricting it to you, the system and the Administrators group"
        $sid = Get-CurrentUserSid
        $icacls = Join-Path $env:SystemRoot 'System32\icacls.exe'
        # The grants come first, while the folder is still readable by inheritance, and only then is inheritance cut:
        # a failure in the middle can never leave the folder closed even to the person.
        $grant = Invoke-Tool -Exe $icacls -ArgumentList @($Settings.DataDir, '/grant:r', "*${sid}:(OI)(CI)F", '/grant:r', '*S-1-5-18:(OI)(CI)F', '/grant:r', '*S-1-5-32-544:(OI)(CI)F')
        if ($grant.Code -ne 0) { throw "icacls could not give you, the system and the Administrators group access to '$($Settings.DataDir)' ($($grant.Output)). Nothing was removed from the folder." }
        $cut = Invoke-Tool -Exe $icacls -ArgumentList @($Settings.DataDir, '/inheritance:r')
        if ($cut.Code -ne 0) {
            $null = Invoke-Tool -Exe $icacls -ArgumentList @($Settings.DataDir, '/grant:r', "*${sid}:(OI)(CI)F", '/grant:r', '*S-1-5-18:(OI)(CI)F')
            throw "icacls could not stop the folder '$($Settings.DataDir)' from inheriting access ($($cut.Output)). You and the system were given access again, so the folder is still yours to open, but it is not private yet."
        }
        $check = Invoke-AclCheck -Bun $Settings.Bun -OpenbotRoot $Settings.OpenbotRoot -Mode 'folder' -Path $Settings.DataDir
        if ($check.Ok) { Say "  data folder: $($check.Output)"; return }
    }
    throw (Get-AclRefusal -Path $Settings.DataDir -Output $check.Output)
}

function Assert-StateFolderPrivate {
    # stop, status and open trust what is in the data folder (state.json names the Postgres programs to run, the
    # settings file holds the installation secret), so the folder is judged first, without fix mode. It needs bun,
    # which runs the one access-list rule; bun comes from -Bun, the config file or the search path.
    param($Context)
    if (-not (Test-Path -LiteralPath $Context.DataDir)) { throw "Not set up here yet (there is no folder '$($Context.DataDir)'). Run: freeduet.ps1 setup" }
    $bun = Find-Tool -Given ([string](Resolve-Setting $Bun $Context.Cfg 'bun' $null)) -Name 'bun' -Required $true -Hint 'It is needed to check the data folder before anything in it is trusted. Give it with -Bun or the config file.'
    $settings = [pscustomobject]@{ Bun = $bun; OpenbotRoot = $Context.OpenbotRoot; DataDir = $Context.DataDir }
    Assert-DataFolderPrivate -Settings $settings -MayFix $false
    return $settings
}

function Assert-SettingsFilePrivate {
    param($Settings, $Context)
    if (-not (Test-Path -LiteralPath $Context.EnvPath)) { return }
    $check = Invoke-AclCheck -Bun $Settings.Bun -OpenbotRoot $Settings.OpenbotRoot -Mode 'strict' -Path $Context.EnvPath
    if (-not $check.Ok) { throw (Get-AclRefusal -Path $Context.EnvPath -Output $check.Output) }
}

# ---------------------------------------------------------------------------------------------------------------
# Postgres
# ---------------------------------------------------------------------------------------------------------------

function Get-PgTool { param($Settings, [string]$Name) return (Join-Path $Settings.PostgresBin "$Name.exe") }

function Test-PostgresOursReady {
    # Ready AND ours (Test-PostgresOurs): the answer that lets the launcher use a running Postgres.
    param($Settings, $Context)
    return ((Test-PostgresOurs -PgData $Context.PgData -Port $Settings.PostgresPort) -and (Test-PostgresReady -Settings $Settings))
}

function Test-PostgresReady {
    param($Settings)
    $r = Invoke-Tool -Exe (Get-PgTool $Settings 'pg_isready') -ArgumentList @('-h', '127.0.0.1', '-p', "$($Settings.PostgresPort)")
    return ($r.Code -eq 0)
}

function Start-Postgres {
    param($Settings, $Context)
    if (Test-PostgresOursReady -Settings $Settings -Context $Context) { Say '  postgres: already running (ours)'; return }
    # Anything else that holds the port, a Postgres that answers included, is not ours and is never used.
    if (-not (Test-PortFree -Port $Settings.PostgresPort)) {
        throw (Get-PortRefusal -Port $Settings.PostgresPort -What 'the database' -Parameter 'PostgresPort' -Holder (Get-PortHolder -Port $Settings.PostgresPort))
    }
    New-Folder $Context.LogDir
    $out = Join-Path $Context.LogDir 'pg_ctl.out.log'
    $err = Join-Path $Context.LogDir 'pg_ctl.err.log'
    $ctl = Start-Child -Exe (Get-PgTool $Settings 'pg_ctl') -WorkingDirectory $Context.DataDir -Environment @{} -OutLog $out -ErrLog $err `
        -ArgumentList @('start', '-D', $Context.PgData, '-l', (Join-Path $Context.LogDir 'postgres.log'), '-o', "-p $($Settings.PostgresPort) -c listen_addresses=127.0.0.1")
    if (-not $ctl.WaitForExit(30000)) { Say '  pg_ctl start did not return in 30 s' 'Yellow' }
    for ($i = 1; $i -le 60; $i++) {
        if (Test-PostgresOursReady -Settings $Settings -Context $Context) { Say "  postgres: ready after $i s (port $($Settings.PostgresPort))"; return }
        Start-Sleep -Seconds 1
    }
    $tail = ''
    if (Test-Path -LiteralPath (Join-Path $Context.LogDir 'postgres.log')) { $tail = (Get-Content -LiteralPath (Join-Path $Context.LogDir 'postgres.log') -Tail 15) -join "`n" }
    throw (Hide-Secrets -Text "Postgres did not answer within 60 s. The end of its log ($($Context.LogDir)\postgres.log):`n$tail")
}

function Stop-Postgres {
    param([string]$PostgresBin, [string]$PgData, [string]$LogDir)
    if (-not $PostgresBin -or -not $PgData -or -not (Test-Path -LiteralPath (Join-Path $PgData 'postmaster.pid'))) { return $true }
    New-Folder $LogDir
    $stop = Start-Child -Exe (Join-Path $PostgresBin 'pg_ctl.exe') -WorkingDirectory $LogDir -Environment @{} `
        -OutLog (Join-Path $LogDir 'pg_stop.out.log') -ErrLog (Join-Path $LogDir 'pg_stop.err.log') -ArgumentList @('stop', '-D', $PgData, '-m', 'fast', '-w', '-t', '60')
    if (-not $stop.WaitForExit(90000)) { return $false }
    return (-not (Test-Path -LiteralPath (Join-Path $PgData 'postmaster.pid')))
}

function Invoke-Psql {
    param($Settings, $Map, [string]$Database, [string]$Sql)
    return (Invoke-Tool -Exe (Get-PgTool $Settings 'psql') -Environment @{ PGPASSWORD = $Map['POSTGRES_PASSWORD'] } `
        -ArgumentList @('-h', '127.0.0.1', '-p', "$($Settings.PostgresPort)", '-U', 'openbot', '-d', $Database, '-tA', '-v', 'ON_ERROR_STOP=1', '-c', $Sql))
}

function Install-PgVectorFiles {
    # Copies the pgvector files into the Postgres install, which is what `nmake install` does. Postgres' own folder.
    param($Settings)
    $root = Split-Path -Parent $Settings.PostgresBin
    $control = Join-Path $root 'share\extension\vector.control'
    if (Test-Path -LiteralPath $control) { Say '  pgvector: already in the Postgres install'; return }
    if (-not $Settings.PgVectorDir) { throw "This Postgres has no pgvector and none was given. Give -PgVectorDir the folder that holds lib\vector.dll and share\extension (the pgvector-windows artifact of the CI)." }
    $dll = Join-Path $Settings.PgVectorDir 'lib\vector.dll'
    if (-not (Test-Path -LiteralPath $dll)) { throw "'$($Settings.PgVectorDir)' has no lib\vector.dll." }
    try {
        Copy-Item -LiteralPath $dll -Destination (Join-Path $root 'lib\') -Force
        Copy-Item -Path (Join-Path $Settings.PgVectorDir 'share\extension\*') -Destination (Join-Path $root 'share\extension\') -Force
    } catch {
        throw "pgvector could not be copied into '$root' ($($_.Exception.Message)). That folder may need an administrator; copy the files by hand or use a Postgres folder of your own."
    }
    Say "  pgvector: installed into $root"
}

function Invoke-Migrations {
    param($Settings, $Context, $Map)
    $log = Join-Path $Context.LogDir 'migrate.log'
    $r = Invoke-Tool -Exe $Settings.Bun -ArgumentList @('--no-env-file', 'server/scripts/migrate.ts') -Environment @{ DATABASE_URL = (Get-DatabaseUrl -Settings $Settings -Map $Map) } -WorkingDirectory $Settings.OpenbotRoot
    [System.IO.File]::WriteAllText($log, $r.Output, (Get-Utf8NoBom))
    if ($r.Code -ne 0) { throw "The migrations did not apply (log: $log). The last lines:`n$(($r.Output -split "`n" | Select-Object -Last 8) -join "`n")" }
    Say '  migrations: applied'
}

# ---------------------------------------------------------------------------------------------------------------
# setup
# ---------------------------------------------------------------------------------------------------------------

function Invoke-Setup {
    $ctx = Get-Context
    $settings = Get-Settings -Context $ctx
    Assert-Sources -Settings $settings
    Assert-Python -Settings $settings
    Say "Setting FreeDuet up in $($ctx.DataDir)" 'Cyan'
    Assert-AppBuilt -Settings $settings
    if (-not (Test-PostgresOurs -PgData $ctx.PgData -Port $settings.PostgresPort)) {
        Assert-PortsFree -Wanted @(@{ Port = $settings.PostgresPort; What = 'the database'; Parameter = 'PostgresPort' })
    }

    $existed = Test-Path -LiteralPath $ctx.DataDir
    foreach ($folder in $ctx.DataDir, $ctx.LogDir, $ctx.RunDir, $ctx.TempDir, (Join-Path $ctx.DataDir 'claude'), (Join-Path $ctx.DataDir 'agent-data'), (Join-Path $ctx.DataDir 'postgres')) { New-Folder $folder }
    # Fixable when setup made the folder, or made it on an earlier run that stopped before any secret or database was
    # put in it; never a folder that already holds either.
    $holdsNothing = (-not (Test-Path -LiteralPath $ctx.EnvPath)) -and (-not (Test-Path -LiteralPath (Join-Path $ctx.PgData 'PG_VERSION')))
    Assert-DataFolderPrivate -Settings $settings -MayFix ((-not $existed) -or $holdsNothing)

    $map = $ctx.EnvMap
    $made = @(Add-MissingSettings -Map $map)
    $map['SERVER_PORT'] = "$($settings.ServerPort)"
    $map['POSTGRES_PORT'] = "$($settings.PostgresPort)"
    $map['FREEDUET_PORT'] = "$($settings.AgentPort)"
    $map['COMPUTERS_PORT'] = "$($settings.ComputersPort)"
    Write-SecretFile -Path $ctx.EnvPath -Text (ConvertTo-EnvText -Map $map) -Bun $settings.Bun -OpenbotRoot $settings.OpenbotRoot
    Assert-SettingsFilePrivate -Settings $settings -Context $ctx
    $languageDone = Set-PersonLanguage -Map $map -Explicit $Language -Detected (Get-UiLanguageCode)
    if ($languageDone -in 'set', 'detected') { Write-SecretFile -Path $ctx.EnvPath -Text (ConvertTo-EnvText -Map $map) -Bun $settings.Bun -OpenbotRoot $settings.OpenbotRoot; Assert-SettingsFilePrivate -Settings $settings -Context $ctx }
    if ($made.Count -gt 0) { Say "  settings: made $($made -join ', ') and wrote them to freeduet.env (owner-only; no value is shown)" }
    else { Say '  settings: freeduet.env already complete' }

    switch ($languageDone) {
        'set'      { Say "  language: $($map['FREEDUET_PERSON_LANGUAGE']) (from -Language)" }
        'detected' { Say "  language: $($map['FREEDUET_PERSON_LANGUAGE']) (from the Windows display language; change it with setup -Language xx)" }
        'kept'     { Say "  language: $($map['FREEDUET_PERSON_LANGUAGE']) (kept)" }
        default    { Say '  language: not set (the Windows display language is not one FreeDuet has; setup -Language xx sets it)' }
    }

    Install-PgVectorFiles -Settings $settings

    $startedHere = $false
    if (-not (Test-Path -LiteralPath (Join-Path $ctx.PgData 'PG_VERSION'))) {
        Say '  postgres: making the cluster'
        $pwfile = Join-Path $ctx.RunDir 'pg-initial.txt'
        [System.IO.File]::WriteAllText($pwfile, $map['POSTGRES_PASSWORD'], (Get-Utf8NoBom))
        try {
            $init = Invoke-Tool -Exe (Get-PgTool $settings 'initdb') -ArgumentList @('-D', $ctx.PgData, '-U', 'openbot', '-E', 'UTF8', '--auth=scram-sha-256', "--pwfile=$pwfile")
        } finally {
            Remove-Item -LiteralPath $pwfile -Force -ErrorAction SilentlyContinue
        }
        if ($init.Code -ne 0) { throw "initdb failed: $($init.Output)" }
    } else {
        Say '  postgres: the cluster already exists'
    }
    try {
        $wasReady = Test-PostgresOursReady -Settings $settings -Context $ctx
        Start-Postgres -Settings $settings -Context $ctx
        $startedHere = -not $wasReady
        $exists = Invoke-Psql -Settings $settings -Map $map -Database 'postgres' -Sql "select 1 from pg_database where datname = 'openbot'"
        if ($exists.Code -ne 0) { throw "Could not ask Postgres: $($exists.Output)" }
        if ($exists.Output -ne '1') {
            $created = Invoke-Tool -Exe (Get-PgTool $settings 'createdb') -Environment @{ PGPASSWORD = $map['POSTGRES_PASSWORD'] } -ArgumentList @('-h', '127.0.0.1', '-p', "$($settings.PostgresPort)", '-U', 'openbot', 'openbot')
            if ($created.Code -ne 0) { throw "createdb failed: $($created.Output)" }
        }
        $vector = Invoke-Psql -Settings $settings -Map $map -Database 'openbot' -Sql "select count(*) from pg_available_extensions where name = 'vector'"
        if ($vector.Output -ne '1') { throw 'This Postgres does not offer the vector extension, which the first migration needs. Give -PgVectorDir.' }
        Invoke-Migrations -Settings $settings -Context $ctx -Map $map
    } finally {
        if ($startedHere) {
            if (Stop-Postgres -PostgresBin $settings.PostgresBin -PgData $ctx.PgData -LogDir $ctx.LogDir) { Say '  postgres: stopped again' }
            else { Say '  postgres: did NOT stop; run stop' 'Yellow' }
        }
    }
    $offer = Get-BrainOffer -Context $ctx
    if ($null -ne $offer) { Say $offer }
    Say 'Setup is done. Next: freeduet.ps1 start' 'Green'
}

# ---------------------------------------------------------------------------------------------------------------
# start
# ---------------------------------------------------------------------------------------------------------------

function Start-Part {
    # Starts one child, records it at once (id and start time), and says how it went.
    param($Context, $Settings, $State, [string]$Name, [string]$Exe, [string[]]$ArgumentList, [string]$WorkingDirectory, [hashtable]$Environment)
    $out = Join-Path $Context.LogDir "$Name.out.log"
    $err = Join-Path $Context.LogDir "$Name.err.log"
    $process = Start-Child -Exe $Exe -ArgumentList $ArgumentList -WorkingDirectory $WorkingDirectory -Environment $Environment -OutLog $out -ErrLog $err
    $State[$Name] = Get-ProcessIdentity -Process $process
    $State["${Name}Logs"] = @($out, $err)
    Save-State -Path $Context.StatePath -State $State
    return $process
}

function Show-LogTail {
    param([string]$Path)
    if (Test-Path -LiteralPath $Path) { Say (Hide-Secrets -Text ((Get-Content -LiteralPath $Path -Tail 12) -join "`n")) 'DarkGray' }
}

function Invoke-Start {
    $ctx = Get-Context
    if (-not (Test-Path -LiteralPath $ctx.EnvPath)) { throw "FreeDuet is not set up in '$($ctx.DataDir)'. Run: freeduet.ps1 setup" }
    $settings = Get-Settings -Context $ctx
    Assert-Sources -Settings $settings
    Assert-Python -Settings $settings
    $state = Read-State -Path $ctx.StatePath
    if ($null -ne $state) {
        $alive = @('server', 'worker', 'agent', 'computers') | Where-Object { Test-OurProcess -Entry $state.$_ }
        if (@($alive).Count -gt 0) { throw "FreeDuet is already running here (status shows it). Stop it first with: freeduet.ps1 stop" }
    }
    Say "Starting FreeDuet from $($ctx.DataDir)" 'Cyan'
    Assert-DataFolderPrivate -Settings $settings -MayFix $false
    Assert-SettingsFilePrivate -Settings $settings -Context $ctx
    Assert-AppBuilt -Settings $settings
    $busy = @()
    if (-not (Test-PostgresOursReady -Settings $settings -Context $ctx)) { $busy += @{ Port = $settings.PostgresPort; What = 'the database'; Parameter = 'PostgresPort' } }
    $busy += @{ Port = $settings.ServerPort; What = 'the FreeDuet server and app'; Parameter = 'ServerPort' }
    $busy += @{ Port = $settings.AgentPort; What = 'agent-freeduet, the members'' engine'; Parameter = 'AgentPort' }
    if (Test-ComputersEnabled -Settings $settings) { $busy += @{ Port = $settings.ComputersPort; What = 'the members'' computers (their supervisor)'; Parameter = 'ComputersPort' } }
    Assert-PortsFree -Wanted $busy

    $map = $ctx.EnvMap
    $made = @(Add-MissingSettings -Map $map)
    if ($made.Count -gt 0) {
        Write-SecretFile -Path $ctx.EnvPath -Text (ConvertTo-EnvText -Map $map) -Bun $settings.Bun -OpenbotRoot $settings.OpenbotRoot
        Say "  settings: made $($made -join ', ')"
    }
    foreach ($folder in $ctx.LogDir, $ctx.RunDir, $ctx.TempDir, (Join-Path $ctx.DataDir 'claude'), (Join-Path $ctx.DataDir 'agent-data')) { New-Folder $folder }

    $clock = [System.Diagnostics.Stopwatch]::StartNew()
    $state = @{ version = 1; dataDir = $ctx.DataDir; postgresBin = $settings.PostgresBin; pgData = $ctx.PgData; logDir = $ctx.LogDir
        ports = @{ server = $settings.ServerPort; postgres = $settings.PostgresPort; agent = $settings.AgentPort; computers = $settings.ComputersPort }
        computersBrowser = [string]$settings.Computers.Browser }
    Save-State -Path $ctx.StatePath -State $state
    try {
        Start-Postgres -Settings $settings -Context $ctx
        Invoke-Migrations -Settings $settings -Context $ctx -Map $map

        # D310: before the server, which asks the computers' supervisor once at its own start for the setup page's computer row
        # and keeps that answer until a recheck; a supervisor that is not up yet made the row say the service did not answer.
        if (Test-ComputersEnabled -Settings $settings) {
            New-Folder (Join-Path $ctx.DataDir 'computers')
            $supervisor = Start-Part -Context $ctx -Settings $settings -State $state -Name 'computers' -Exe $settings.Bun -WorkingDirectory (Join-Path $settings.OpenbotRoot 'supervisor') `
                -ArgumentList @('--no-env-file', 'src/native.ts') -Environment (Get-ComputersEnv -Settings $settings -Map $map)
            $took = Wait-Http -Url "http://127.0.0.1:$($settings.ComputersPort)/health" -Seconds 30 -Process $supervisor
            if ($took -lt 0) { Show-LogTail (Join-Path $ctx.LogDir 'computers.err.log'); Show-LogTail (Join-Path $ctx.LogDir 'computers.out.log'); throw "The computers' supervisor did not answer on port $($settings.ComputersPort) (logs in $($ctx.LogDir))." }
            Say "  computers: browser-only, in $(Get-BrowserName -Browser $settings.Computers.Browser), started on demand (supervisor on port $($settings.ComputersPort), idle stop after 15 minutes)"
        } else {
            Say "  computers: none ($($settings.Computers.Reason))" 'Yellow'
        }
        $serverUrl = "http://127.0.0.1:$($settings.ServerPort)"
        $server = Start-Part -Context $ctx -Settings $settings -State $state -Name 'server' -Exe $settings.Bun -WorkingDirectory (Join-Path $settings.OpenbotRoot 'server') `
            -ArgumentList @('--no-env-file', 'src/production-entry.ts') -Environment (Get-ServerEnv -Settings $settings -Map $map)
        $took = Wait-Http -Url "$serverUrl/health" -Seconds 90 -Process $server
        if ($took -lt 0) { Show-LogTail (Join-Path $ctx.LogDir 'server.err.log'); Show-LogTail (Join-Path $ctx.LogDir 'server.out.log'); throw "The server did not answer on $serverUrl/health (logs in $($ctx.LogDir))." }
        Say "  server: answering after $took s (port $($settings.ServerPort))"

        $worker = Start-Part -Context $ctx -Settings $settings -State $state -Name 'worker' -Exe $settings.Bun -WorkingDirectory $settings.OpenbotRoot `
            -ArgumentList @('--no-env-file', 'worker/src/index.ts') -Environment (Get-WorkerEnv -Settings $settings -Map $map)
        Start-Sleep -Seconds 2
        if ($worker.HasExited) { Show-LogTail (Join-Path $ctx.LogDir 'worker.err.log'); throw "The worker exited at once (logs in $($ctx.LogDir))." }
        Say '  worker: running'

        $agent = Start-Part -Context $ctx -Settings $settings -State $state -Name 'agent' -Exe $settings.Python -WorkingDirectory (Join-Path $settings.OpenbotRoot 'agent-freeduet') `
            -ArgumentList @('-m', 'uvicorn', 'freeduet.app:app', '--host', '127.0.0.1', '--port', "$($settings.AgentPort)") -Environment (Get-AgentEnv -Settings $settings -Map $map)
        $took = Wait-Http -Url "http://127.0.0.1:$($settings.AgentPort)/health" -Seconds 60 -Process $agent
        if ($took -lt 0) { Show-LogTail (Join-Path $ctx.LogDir 'agent.err.log'); throw "agent-freeduet did not answer on port $($settings.AgentPort) (logs in $($ctx.LogDir))." }
        Say "  agent-freeduet: answering after $took s (port $($settings.AgentPort))"
        $brainLine = Start-BrainPart -Context $ctx -State $state -Map $map
        if ($brainLine) { Say "  $brainLine" $(if ($brainLine -like 'brain: not started*') { 'Yellow' } else { 'Gray' }) }
        if (-not $settings.Claude) { Say '  claude: no claude.exe was given or found, so members will say Claude Code is not installed. Give -Claude.' 'Yellow' }
    } catch {
        Say "Start failed: $($_.Exception.Message)" 'Red'
        Say 'Ending what was started...' 'Yellow'
        Invoke-Stop -Quiet
        throw 'FreeDuet did not start.'
    }
    $clock.Stop()
    Say ("Ready in {0:n1} s. The app: http://localhost:{1}/   (first time in a browser: freeduet.ps1 open)" -f $clock.Elapsed.TotalSeconds, $settings.ServerPort) 'Green'
    if (Test-ComputersEnabled -Settings $settings) { Say "Members have browser-only computers: they browse and work with files in their own $(Get-BrowserName -Browser $settings.Computers.Browser), with no shell. They start when needed." 'DarkGray' }
    else { Say "Members have no computer: they cannot browse the web or work with files of their own ($($settings.Computers.Reason))." 'DarkGray' }
}

# ---------------------------------------------------------------------------------------------------------------
# stop, status, open
# ---------------------------------------------------------------------------------------------------------------

function Invoke-Stop {
    param([switch]$Quiet)
    $ctx = Get-Context
    if (-not (Test-Path -LiteralPath $ctx.StatePath)) { if (-not $Quiet) { Say 'Nothing recorded as running here.' }; return }
    $null = Assert-StateFolderPrivate -Context $ctx
    $state = Read-State -Path $ctx.StatePath
    if ($null -eq $state) { if (-not $Quiet) { Say 'Nothing recorded as running here.' }; return }
    $parts = @('brain', 'computers', 'worker', 'agent', 'server')
    $brainLine = Stop-BrainPart -Context $ctx -State $state -Map $ctx.EnvMap
    if ($brainLine) { Say "  $brainLine" }
    $ours = @($parts | Where-Object { Test-OurProcess -Entry $state.$_ })
    if ($ours.Count -gt 0) {
        foreach ($name in $ours) { Stop-OurTree -Entry $state.$name }
        for ($i = 1; $i -le 20; $i++) {
            if (@($parts | Where-Object { Test-OurProcess -Entry $state.$_ }).Count -eq 0) { break }
            Start-Sleep -Milliseconds 500
        }
    }
    foreach ($name in $parts) {
        if (Test-OurProcess -Entry $state.$name) { Say "  ${name}: still running after the stop" 'Red' } elseif ($ours -contains $name) { Say "  ${name}: stopped" }
    }
    $stopped = Stop-Postgres -PostgresBin $state.postgresBin -PgData $state.pgData -LogDir $state.logDir
    if ($stopped) { Say '  postgres: stopped' } else { Say '  postgres: did NOT stop (pg_ctl stop -m fast); see pg_stop.err.log' 'Red' }
    $left = @($parts | Where-Object { Test-OurProcess -Entry $state.$_ })
    if ($left.Count -eq 0 -and $stopped) {
        Remove-Item -LiteralPath $ctx.StatePath -Force -ErrorAction SilentlyContinue
        if (-not $Quiet) { Say 'FreeDuet is stopped.' 'Green' }
    } elseif (-not $Quiet) {
        throw 'Something is still running. Run stop again, and read the lines above.'
    }
}

function Get-PartLine {
    param([string]$Name, [bool]$Up, [string]$Detail)
    $word = 'DOWN   '
    if ($Up) { $word = 'running' }
    return ('{0,-14} {1} {2}' -f $Name, $word, $Detail)
}

function Get-ClaudeLine {
    # Asks the CLI itself, as claude_cli.py does (`claude auth status`), and says only yes, no or
    # unknown. Nothing in the CLI's folder is opened, listed or printed by this launcher.
    param($Context)
    $claude = Find-Tool -Given ([string](Resolve-Setting $Claude $Context.Cfg 'claude' $null)) -Name 'claude' -Required $false -Hint ''
    if (-not $claude) { return 'claude         unknown (no claude.exe was given or found)' }
    # Run with its input closed (an empty file) and a time limit, its output in a file of ours: a CLI that waits for
    # input, or for a network answer, must not hold `status` for ever. Only the process started here is ended.
    $stamp = [guid]::NewGuid().ToString('N')
    $inFile = Join-Path $Context.TempDir "claude-probe-$stamp.in"
    $outFile = Join-Path $Context.TempDir "claude-probe-$stamp.out"
    $errFile = Join-Path $Context.TempDir "claude-probe-$stamp.err"
    $text = ''
    try {
        New-Folder $Context.TempDir
        [System.IO.File]::WriteAllBytes($inFile, (New-Object byte[] 0))
        $saved = Enter-ChildEnvironment -Environment (Add-ProxyEnv -Environment @{ CLAUDE_CONFIG_DIR = (Join-Path $Context.DataDir 'claude'); DISABLE_AUTOUPDATER = '1'; TEMP = $Context.TempDir; TMP = $Context.TempDir })
        try {
            $probeArgs = @{
                FilePath               = $claude
                ArgumentList           = @('auth', 'status')
                WorkingDirectory       = (Get-ClaudeWorkDir -DataDir $Context.DataDir)
                RedirectStandardInput  = $inFile
                RedirectStandardOutput = $outFile
                RedirectStandardError  = $errFile
                PassThru               = $true
                WindowStyle            = 'Hidden'
            }
            $probe = Start-Process @probeArgs
        } finally {
            Exit-ChildEnvironment -Saved $saved
        }
        $null = $probe.Handle
        if (-not $probe.WaitForExit(15000)) {
            Stop-OurTree -Entry ([pscustomobject](Get-ProcessIdentity -Process $probe))
            return 'claude         unknown (the CLI did not answer in 15 s)'
        }
        if (Test-Path -LiteralPath $outFile) { $text = [System.IO.File]::ReadAllText($outFile) }
    } catch {
        return 'claude         unknown (the CLI could not be run)'
    } finally {
        Remove-Item -LiteralPath $inFile, $outFile, $errFile -Force -ErrorAction SilentlyContinue
    }
    $answer = @{ Output = $text }
    if ($answer.Output -match '"loggedIn"\s*:\s*true') { return 'claude         signed in' }
    if ($answer.Output -match '"loggedIn"\s*:\s*false') { return 'claude         NOT signed in (run: freeduet.ps1 login)' }
    return 'claude         unknown (the CLI did not say)'
}

function Invoke-Login {
    $ctx = Get-Context
    $null = Assert-StateFolderPrivate -Context $ctx
    $claude = Find-Tool -Given ([string](Resolve-Setting $Claude $ctx.Cfg 'claude' $null)) -Name 'claude' -Required $true -Hint 'Give it with -Claude or the config file.'
    $config = Join-Path $ctx.DataDir 'claude'
    New-Folder $config
    Say "Starting Claude Code in this window. Type /login, follow its page, then /exit. Its login is kept in FreeDuet's own folder; this launcher never reads it." 'Cyan'
    $saved = Enter-ChildEnvironment -Environment (Add-ProxyEnv -Environment @{ CLAUDE_CONFIG_DIR = $config; DISABLE_AUTOUPDATER = '1'; TEMP = $ctx.TempDir; TMP = $ctx.TempDir })
    try {
        Start-Process -FilePath $claude -NoNewWindow -Wait -WorkingDirectory (Get-ClaudeWorkDir -DataDir $ctx.DataDir)
    } finally {
        Exit-ChildEnvironment -Saved $saved
    }
    Say (Get-ClaudeLine -Context $ctx)
}

function Invoke-Status {
    $ctx = Get-Context
    $null = Assert-StateFolderPrivate -Context $ctx
    $state = Read-State -Path $ctx.StatePath
    $allUp = $true
    $postgresBin = $null; $pgPort = $ctx.PostgresPort; $serverPort = $ctx.ServerPort; $agentPort = $ctx.AgentPort
    if ($null -ne $state) { $postgresBin = $state.postgresBin; $pgPort = [int]$state.ports.postgres; $serverPort = [int]$state.ports.server; $agentPort = [int]$state.ports.agent }
    $pgUp = $false
    if ($postgresBin) {
        $r = Invoke-Tool -Exe (Join-Path $postgresBin 'pg_isready.exe') -ArgumentList @('-h', '127.0.0.1', '-p', "$pgPort")
        $pgUp = ($r.Code -eq 0)
    }
    Say (Get-PartLine 'postgres' $pgUp "port $pgPort")
    $allUp = $allUp -and $pgUp
    foreach ($name in 'server', 'worker', 'agent') {
        $entry = $null
        if ($null -ne $state) { $entry = $state.$name }
        $up = Test-OurProcess -Entry $entry
        $detail = ''
        if ($up) {
            $p = Get-Process -Id ([int]$entry.pid) -ErrorAction SilentlyContinue
            $detail = "pid $($entry.pid), memory $(Format-Mb $p.WorkingSet64) in use, $(Format-Mb $p.PrivateMemorySize64) private"
            if ($name -eq 'server') { $answer = Get-Http -Url "http://127.0.0.1:$serverPort/health" -TimeoutSeconds 3; $up = ($answer.Code -eq 200); $detail += ", port $serverPort, /health $($answer.Code)" }
            if ($name -eq 'agent') { $answer = Get-Http -Url "http://127.0.0.1:$agentPort/health" -TimeoutSeconds 3; $up = ($answer.Code -eq 200); $detail += ", port $agentPort, /health $($answer.Code)" }
        }
        Say (Get-PartLine $name $up $detail)
        $allUp = $allUp -and $up
    }
    $brain = Get-BrainLine -Context $ctx -State $state
    Say $brain.Line
    $allUp = $allUp -and $brain.Up
    $computers = Get-ComputersLine -Context $ctx -State $state
    Say $computers.Line
    $allUp = $allUp -and $computers.Up
    Say (Get-ClaudeLine -Context $ctx)
    if (-not $allUp) { exit 1 }
}

function Get-ComputersLine {
    # The `status` line for the members' computers. None is not a failure; a supervisor that was started and is not
    # answering is. Asks the supervisor (with its own secret, from the settings file) which computers run now.
    param($Context, $State)
    $entry = $null
    if ($null -ne $State) { $entry = $State.computers }
    if ($null -eq $entry) { return @{ Up = $true; Line = 'computers      none    (no browser-only computers in this run: Chrome and Edge or the computer''s packages are missing, or computers are off)' } }
    $up = Test-OurProcess -Entry $entry
    if (-not $up) { return @{ Up = $false; Line = (Get-PartLine 'computers' $false '(the supervisor is not running)') } }
    $port = [int]$State.ports.computers
    $secret = $Context.EnvMap['SUPERVISOR_TOKEN']
    $reply = Get-Http -Url "http://127.0.0.1:$port/computers" -Headers @{ Authorization = "Bearer $secret" } -TimeoutSeconds 3
    $browserKey = 'chrome'
    if ($State.PSObject.Properties['computersBrowser'] -and $State.computersBrowser) { $browserKey = [string]$State.computersBrowser }
    $count = 'unknown'
    if ($reply.Code -eq 200) { try { $count = @(([string]$reply.Body | ConvertFrom-Json).computers).Count } catch { } }
    return @{ Up = ($reply.Code -eq 200); Line = (Get-PartLine 'computers' ($reply.Code -eq 200) "browser-only ($(Get-BrowserName -Browser $browserKey)), started on demand, pid $($entry.pid), port $port, $count member computer(s) running now (no shell)") }
}

function Invoke-Open {
    $ctx = Get-Context
    $checked = Assert-StateFolderPrivate -Context $ctx
    Assert-SettingsFilePrivate -Settings $checked -Context $ctx
    $secret = $ctx.EnvMap['FREEDUET_INSTALL_SECRET']
    if (-not $secret) { throw 'There is no installation secret yet. Run setup first.' }
    $reply = Get-Http -Url "http://127.0.0.1:$($ctx.ServerPort)/internal/pairing" -Method 'POST' -Headers @{ Authorization = "Bearer $secret" }
    if ($reply.Code -eq 0) { throw "The server is not answering on port $($ctx.ServerPort). Run: freeduet.ps1 start" }
    if ($reply.Code -ne 200) { throw "The server answered HTTP $($reply.Code) to the request for a link." }
    $path = ([string]$reply.Body | ConvertFrom-Json).path
    if ($path -notmatch '^/api/pair\?token=[A-Za-z0-9_-]+$') { throw 'The server''s answer was not a link.' }
    $link = "http://localhost:$($ctx.ServerPort)$path"
    if ($NoBrowser) { Say $link; return }
    Start-Process $link
    Say 'Opened your browser. The link works once, for two minutes.' 'Green'
}

# ---------------------------------------------------------------------------------------------------------------
# brain: the local model (D298). Optional. Offered only on a PC with at least 16 GB of RAM; nothing is downloaded or
# started without the person's own command; the model listens on 127.0.0.1 only.
# ---------------------------------------------------------------------------------------------------------------

function Get-BrainChoice {
    # D312: 'lfm' or 'bonsai', or $null when this PC gets no brain. The person's word (-BrainModel, brainModel) first; then,
    # unless this is an install, the model that is installed; then the memory (Resolve-BrainModel).
    param($Context, [switch]$Install)
    $given = Resolve-BrainModel -Bytes $null -Override ([string](Resolve-Setting $BrainModel $Context.Cfg 'brainModel' $null))
    if ($null -ne $given) { return $given }
    if (-not $Install) {
        $b = Read-BrainState -Path $Context.BrainState
        if ($null -ne $b -and ($b.model -eq 'lfm' -or $b.model -eq 'bonsai')) { return [string]$b.model }
    }
    return (Resolve-BrainModel -Bytes (Get-PhysicalRamBytes) -Override '')
}

function Get-BrainSpec {
    # The model's catalogue entry. Model is 'lfm', 'bonsai' or 'custom' (the person's own -BrainCatalog). A PC with no
    # brain by memory still gets the Bonsai entry here (the person's -Force is their own choice).
    param($Context, [switch]$Install)
    $default = Join-Path $PSScriptRoot 'brain-model.json'
    $path = [string](Resolve-Setting $BrainCatalog $Context.Cfg 'brainCatalog' $null)
    if ($path -ne '' -and $path -ne $default) { return @{ Spec = (Get-BrainCatalog -Path $path); Custom = $true; Model = 'custom' } }
    $model = Get-BrainChoice -Context $Context -Install:$Install
    if ($null -eq $model) { $model = 'bonsai' }
    $file = 'brain-model.json'; if ($model -eq 'lfm') { $file = 'brain-model-lfm25.json' }
    return @{ Spec = (Get-BrainCatalog -Path (Join-Path $PSScriptRoot $file)); Custom = $false; Model = $model }
}

function Get-BrainServer {
    # The llama-server.exe the model needs and the pin of its SHA256SUMS.txt: the fork's (Bonsai) or mainline's (LFM2.5).
    param($Context, $Spec, [bool]$Required)
    if ($Spec.Engine -eq 'mainline') {
        $exe = Find-Tool -Given ([string](Resolve-Setting $LlamaServerMainline $Context.Cfg 'llamaServerMainline' $null)) -Name 'llama-server-mainline' -Required $Required `
            -Hint 'Give it with -LlamaServerMainline or llamaServerMainline in the config file: the llama-server.exe built from mainline llama.cpp by the CI job "local brain" (variant mainline, design document, section 16.10).'
        return @{ Exe = $exe; Pin = [string](Resolve-Setting $null $Context.Cfg 'llamaServerMainlineSha256' $null); Engine = 'mainline' }
    }
    return @{ Exe = (Get-LlamaServerPath -Context $Context -Required $Required); Pin = [string](Resolve-Setting $null $Context.Cfg 'llamaServerSha256' $null); Engine = 'fork' }
}

function Get-BrainProbeSpec {
    # The test model's catalogue; Custom is true when the person's own (brainProbeCatalog) replaces the shipped one.
    param($Context)
    $default = Join-Path $PSScriptRoot 'brain-probe.json'
    $path = [string](Resolve-Setting $null $Context.Cfg 'brainProbeCatalog' $default)
    return @{ Spec = (Get-BrainCatalog -Path $path); Custom = ($path -ne $default) }
}

function Get-LlamaServerPath {
    param($Context, [bool]$Required)
    return (Find-Tool -Given ([string](Resolve-Setting $LlamaServer $Context.Cfg 'llamaServer' $null)) -Name 'llama-server' -Required $Required `
        -Hint 'Give it with -LlamaServer or llamaServer in the config file: the llama-server.exe built by the CI job "local brain" (design document, section 16).')
}

function ConvertTo-StateTable {
    # The state file read back as a hashtable, so a part can be added to it and it can be saved again.
    param($State)
    $h = @{}
    foreach ($p in $State.PSObject.Properties) { $h[$p.Name] = $p.Value }
    $ports = @{}
    if ($null -ne $State.ports) { foreach ($p in $State.ports.PSObject.Properties) { $ports[$p.Name] = $p.Value } }
    $h['ports'] = $ports
    return $h
}

function Get-BrainOffer {
    # One line, only when this PC qualifies and no brain is installed yet. Nothing else; no download.
    param($Context)
    $ram = Get-PhysicalRamBytes
    if ($null -eq $ram) { return $null }
    if (Test-Path -LiteralPath $Context.BrainState) { return $null }
    $choice = Get-BrainChoice -Context $Context -Install
    if ($null -eq $choice -or $ram -lt (Get-BrainModelMinRam -Model $choice)) { return $null }
    $s = Get-BrainSpec -Context $Context -Install
    # Offered only when there is something to run it with: a llama-server.exe that is the pinned build (or the person's own,
    # unpinned) and that starts. Otherwise the offer would send the person to a command that stops at its first step.
    $server = Get-BrainServer -Context $Context -Spec $s.Spec -Required $false
    if (-not $server.Exe) { return $null }
    $bin = Test-BrainBinary -ExePath $server.Exe -Pin $server.Pin
    if (-not $bin.Ok) { return $null }
    if (-not (Test-LlamaServerRuns -ExePath $server.Exe -TempDir $Context.TempDir).Ok) { return $null }
    $line = "A local brain is available for this PC: freeduet.ps1 brain install, about $([math]::Round($s.Spec.Size / 1e9, 1)) GB ($($s.Spec.Name))."
    $licence = Get-BrainLicenceSentence -Model $s.Model
    if ($licence) { $line += " $licence" }
    return $line
}

function Get-BrainLine {
    # The `status` line, and whether the brain counts as running. Off is not a failure.
    param($Context, $State)
    $b = Read-BrainState -Path $Context.BrainState
    if ($null -eq $b -or -not $b.enabled) {
        $offer = Get-BrainOffer -Context $Context
        $tail = ''
        if ($null -ne $offer) { $tail = ' (available for this PC: freeduet.ps1 brain install)' } elseif ($null -ne $b) { $tail = " (installed: $($b.file), turn on with brain on)" }
        return @{ Line = "brain          off$tail"; Up = $true; Enabled = $false }
    }
    $port = [int]$b.port
    if ($null -ne $State -and $null -ne $State.ports.brain) { $port = [int]$State.ports.brain }
    $entry = $null
    if ($null -ne $State) { $entry = $State.brain }
    $up = Test-OurProcess -Entry $entry
    $detail = "on, port $port, $($b.alias) (sha256 $($b.sha256.Substring(0, 12))...)"
    if ($up) {
        $p = Get-Process -Id ([int]$entry.pid) -ErrorAction SilentlyContinue
        $answer = Get-Http -Url "http://127.0.0.1:$port/health" -TimeoutSeconds 3
        $word = 'loading'
        if ($answer.Code -eq 200) { $word = 'answering' }
        $detail += ", pid $($entry.pid), memory $(Format-Mb $p.WorkingSet64) in use, $(Format-Mb $p.PrivateMemorySize64) private, /health $($answer.Code) ($word)"
        return @{ Line = (Get-PartLine 'brain' $true $detail); Up = $true; Enabled = $true }
    }
    return @{ Line = (Get-PartLine 'brain' $false "$detail (turned on, but not running: start FreeDuet, or read brain.err.log)"); Up = $false; Enabled = $true }
}

function Start-BrainPart {
    # Starts the brain as one more recorded child and connects the llamacpp card. A brain that cannot start NEVER stops
    # FreeDuet: it says why and goes on without it. Returns a sentence.
    param($Context, $State, $Map)
    $b = Read-BrainState -Path $Context.BrainState
    if ($null -eq $b -or -not $b.enabled) { return $null }
    $skip = { param($why) return "brain: not started. $why" }
    try {
        $spec = (Get-BrainSpec -Context $Context).Spec
        $model = Join-Path $Context.BrainDir $spec.File
        if (-not (Test-Path -LiteralPath $model -PathType Leaf)) { return (& $skip "The model file is missing. Run: freeduet.ps1 brain install") }
        $item = Get-Item -LiteralPath $model
        # The full SHA-256 was checked at install (and by `brain verify`); at every start the file must still be the one that
        # was checked: same size, same time, and the pinned hash on record.
        if ($b.sha256 -ne $spec.Sha256 -or [int64]$b.size -ne $item.Length -or [int64]$b.lastWriteTicks -ne $item.LastWriteTimeUtc.Ticks) {
            return (& $skip 'The model file is not the one that was checked. Run: freeduet.ps1 brain verify (or brain install)')
        }
        $server = Get-BrainServer -Context $Context -Spec $spec -Required $false
        $LlamaExe = $server.Exe
        if (-not $LlamaExe) { return (& $skip 'No llama-server.exe was given for this model. Use -LlamaServer (Bonsai) or -LlamaServerMainline (LFM2.5), or the same names in the config file.') }
        $binary = Test-BrainBinary -ExePath $LlamaExe -Pin $server.Pin
        if (-not $binary.Ok) { return (& $skip "llama-server.exe is not the pinned build: $($binary.Detail).") }
        $why = Test-BrainPortAllowed -Port $Context.BrainPort -Own @($Context.ServerPort, $Context.PostgresPort, $Context.AgentPort)
        if ($null -ne $why) { return (& $skip $why) }
        if (-not (Test-PortFree -Port $Context.BrainPort)) { return (& $skip (Get-PortRefusal -Port $Context.BrainPort -What 'the local brain' -Parameter 'BrainPort' -Holder (Get-PortHolder -Port $Context.BrainPort))) }
        $cores = Get-PhysicalCoreCount
        $logical = 2
        try { $logical = [int](Get-CimInstance Win32_ComputerSystem).NumberOfLogicalProcessors } catch { }
        $threads = Resolve-BrainThreads -Override ([int](Resolve-Setting $BrainThreads $Context.Cfg 'brainThreads' 0)) -Cores $cores -Logical $logical
        $out = Join-Path $Context.LogDir 'brain.out.log'
        $err = Join-Path $Context.LogDir 'brain.err.log'
        $process = Start-Child -Exe $LlamaExe -ArgumentList (Get-BrainArgs -ModelPath $model -Threads $threads -Port $Context.BrainPort -Alias $spec.Alias -Engine $spec.Engine) `
            -WorkingDirectory (Split-Path -Parent $LlamaExe) -Environment (Get-BrainEnv -TempDir $Context.TempDir) -OutLog $out -ErrLog $err
        $State['brain'] = Get-ProcessIdentity -Process $process
        $State['ports']['brain'] = $Context.BrainPort
        Save-State -Path $Context.StatePath -State $State
        Start-Sleep -Seconds 3
        if ($process.HasExited) { Show-LogTail $err; return (& $skip "llama-server.exe exited at once (log: $err).") }
        # The card is connected only when the process we started is the one that holds the port.
        $owner = Test-BrainListener -Port $Context.BrainPort -ChildPid $process.Id
        if ($owner -eq 'other') {
            Stop-OurTree -Entry $State.brain
            return (& $skip "Port $($Context.BrainPort) is held by another program, not by the brain we started, so the card was not connected. Choose another with -BrainPort.")
        }
        $custom = ''
        if ((Get-BrainSpec -Context $Context).Custom) { $custom = ' WARNING: the model is from your own catalogue, not the pinned one.' }
        $connected = Connect-BrainCard -AgentPort $Context.AgentPort -Token $Map['MANAGED_AGENT_TOKEN'] -Key $Map['FREEDUET_LEARNING_KEY'] -BrainPort $Context.BrainPort -Alias $spec.Alias
        return "brain: loading the model on port $($Context.BrainPort) with $threads threads (about 20 to 60 s; status says when it answers). $connected$custom"
    } catch {
        return (& $skip $_.Exception.Message)
    }
}

function Stop-BrainPart {
    param($Context, $State, $Map)
    $line = $null
    if ($null -ne $State -and $null -ne $State.brain) {
        # The card is switched off whether or not the brain process is still alive (it may have died), while the agent is up.
        if ($null -ne $State.agent -and (Test-OurProcess -Entry $State.agent)) {
            $line = Disconnect-BrainCard -AgentPort ([int]$State.ports.agent) -Token $Map['MANAGED_AGENT_TOKEN'] -Key $Map['FREEDUET_LEARNING_KEY'] -BrainPort ([int]$State.ports.brain)
        }
        if (Test-OurProcess -Entry $State.brain) { Stop-OurTree -Entry $State.brain }
    }
    return $line
}

function Invoke-Brain {
    $action = Resolve-BrainAction -Action $Action
    $ctx = Get-Context
    $checked = Assert-StateFolderPrivate -Context $ctx
    $state = Read-State -Path $ctx.StatePath
    $b = Read-BrainState -Path $ctx.BrainState
    switch ($action) {
        'status' {
            $r = Get-BrainLine -Context $ctx -State $state
            Say $r.Line
            $ram = Get-PhysicalRamBytes
            $sp = Get-BrainSpec -Context $ctx
            if ($null -ne $ram) {
                $word = switch (Resolve-BrainModel -Bytes $ram -Override '') { 'lfm' { 'LFM2.5-24B-A2B (32 GB or more)' } 'bonsai' { 'Bonsai-2-27B (16 to 31 GB)' } default { 'none: below the 16 GB the brain asks for (brain install -Force is your own choice)' } }
                Say ("  this PC: {0:n1} GB of RAM, brain by memory: {1}; this one: {2}" -f ($ram / 1e9), $word, $sp.Model)
            }
            $server = Get-BrainServer -Context $ctx -Spec $sp.Spec -Required $false
            if ($null -ne $server.Exe) { $bin = Test-BrainBinary -ExePath $server.Exe -Pin $server.Pin; Say "  program: $($server.Exe) ($($bin.Detail))" }
            if ((Get-BrainSpec -Context $ctx).Custom) { Say '  model: from your own catalogue (-BrainCatalog), not the pinned one' 'Yellow' }
        }
        'probe' {
            $sp = Get-BrainSpec -Context $ctx
            $server = Get-BrainServer -Context $ctx -Spec $sp.Spec -Required $true
            $exe = $server.Exe
            $bin = Test-BrainBinary -ExePath $exe -Pin $server.Pin
            if (-not $bin.Ok) { throw "llama-server.exe is not the pinned build: $($bin.Detail)." }
            if (-not $bin.Pinned) { Say "  program: $exe is UNVERIFIED ($($bin.Detail))" 'Yellow' }
            $probeSpec = Get-BrainProbeSpec -Context $ctx
            if ($probeSpec.Custom) { Say '  test model: from your own catalogue (brainProbeCatalog), not the shipped one' 'Yellow' }
            $load = Invoke-BrainProbe -ExePath $exe -Spec $probeSpec.Spec -Directory (Join-Path $ctx.BrainDir 'probe') -TempDir $ctx.TempDir -LogDir $ctx.LogDir -Engine $sp.Spec.Engine
            if (-not $load.Ok) { throw "llama-server.exe cannot load a model on this PC ($($load.Detail))." }
            Say "The test passed: $($load.Detail)" 'Green'
        }
        'install' {
            $ram = Get-PhysicalRamBytes
            $s = Get-BrainSpec -Context $ctx -Install
            $spec = $s.Spec
            if (-not $Force) {
                if ($null -eq $ram) { throw 'The memory of this PC could not be read, so the local brain is not offered. Use -Force if you know it has enough (16 GB for Bonsai-2-27B, 32 GB for LFM2.5-24B-A2B).' }
                $want = Get-BrainChoice -Context $ctx -Install
                if ($null -eq $want) { throw ("This PC has {0:n1} GB of RAM. The local brain needs 16 GB or more, so it is not offered here. -Force installs it anyway, as your own choice." -f ($ram / 1e9)) }
                $need = Get-BrainModelMinRam -Model $want
                if ($ram -lt $need) { throw ("This PC has {0:n1} GB of RAM. {1} needs {2:n0} GB or more. Use -BrainModel bonsai, or -Force as your own choice." -f ($ram / 1e9), $spec.Name, ($need / 1e9)) }
            }
            $licence = Get-BrainLicenceSentence -Model $s.Model
            if ($licence) { Say "  licence: $licence" 'Yellow' }
            $server = Get-BrainServer -Context $ctx -Spec $spec -Required $true
            $exe = $server.Exe
            $bin = Test-BrainBinary -ExePath $exe -Pin $server.Pin
            if (-not $bin.Ok) { throw "llama-server.exe is not the pinned build: $($bin.Detail)." }
            $runs = Test-LlamaServerRuns -ExePath $exe -TempDir $ctx.TempDir
            if (-not $runs.Ok) { throw "llama-server.exe does not run on this PC: $($runs.Detail)" }
            Say "  program: $exe ($($runs.Detail); $($bin.Detail))"
            $why = Test-BrainPortAllowed -Port $ctx.BrainPort -Own @($ctx.ServerPort, $ctx.PostgresPort, $ctx.AgentPort)
            if ($null -ne $why) { throw $why }
            New-Folder $ctx.BrainDir
            $model = Join-Path $ctx.BrainDir $spec.File
            $needed = $spec.Size + [int64]1GB
            $free = ([System.IO.DriveInfo](Split-Path -Qualifier $ctx.BrainDir)).AvailableFreeSpace
            if (-not (Test-Path -LiteralPath $model) -and $free -lt $needed) { throw ("Not enough free disk space for the model: {0:n1} GB free, {1:n1} GB needed." -f ($free / 1e9), ($needed / 1e9)) }
            if ($s.Custom) { Say '  model: from your own catalogue (-BrainCatalog), not the pinned one' 'Yellow' }
            if (-not (Test-Path -LiteralPath $model)) {
                $probeSpec = Get-BrainProbeSpec -Context $ctx
                if ($probeSpec.Custom) { Say '  test model: from your own catalogue (brainProbeCatalog), not the shipped one' 'Yellow' }
                $load = Invoke-BrainProbe -ExePath $exe -Spec $probeSpec.Spec -Directory (Join-Path $ctx.BrainDir 'probe') -TempDir $ctx.TempDir -LogDir $ctx.LogDir -Engine $spec.Engine
                if (-not $load.Ok) { throw "llama-server.exe cannot load a model on this PC ($($load.Detail)). Nothing was downloaded." }
                Say "  test: $($load.Detail)"
            }
            if (Test-Path -LiteralPath $model) {
                Say '  model: the file is already here, checking its SHA-256'
                $null = Assert-BrainFile -Path $model -Sha256 $spec.Sha256 -Size $spec.Size
            } else {
                Say "  model: downloading $($spec.Name), $([math]::Round($spec.Size / 1e9, 1)) GB, from $(([uri]$spec.Url).Host) (it can be stopped and started again: it resumes)"
                Invoke-BrainDownload -Spec $spec -Destination $model -Report { param($t) Say "    $t" }
            }
            $item = Get-Item -LiteralPath $model
            $enabled = ($null -ne $b -and $b.enabled)
            Save-BrainState -Path $ctx.BrainState -State @{ enabled = $enabled; port = $ctx.BrainPort; file = $spec.File; alias = $spec.Alias; sha256 = $spec.Sha256; size = $item.Length
                lastWriteTicks = $item.LastWriteTimeUtc.Ticks; installedUtc = (Get-Date).ToUniversalTime().ToString('s') + 'Z'; custom = $s.Custom; model = $s.Model }
            Say 'The model is installed and its SHA-256 matches. Next: freeduet.ps1 brain on' 'Green'
        }
        'verify' {
            if ($null -eq $b) { throw 'The brain is not installed. Run: freeduet.ps1 brain install' }
            $spec = (Get-BrainSpec -Context $ctx).Spec
            $model = Join-Path $ctx.BrainDir $spec.File
            Say '  checking the SHA-256 of the model (a minute)'
            $null = Assert-BrainFile -Path $model -Sha256 $spec.Sha256 -Size $spec.Size
            $item = Get-Item -LiteralPath $model
            $b2 = @{}; foreach ($p in $b.PSObject.Properties) { $b2[$p.Name] = $p.Value }
            $b2['size'] = $item.Length; $b2['lastWriteTicks'] = $item.LastWriteTimeUtc.Ticks; $b2['sha256'] = $spec.Sha256
            Save-BrainState -Path $ctx.BrainState -State $b2
            Say 'The model file matches its pinned SHA-256.' 'Green'
        }
        'on' {
            if ($null -eq $b) { throw 'The brain is not installed. Run: freeduet.ps1 brain install' }
            $b2 = @{}; foreach ($p in $b.PSObject.Properties) { $b2[$p.Name] = $p.Value }
            $b2['enabled'] = $true; $b2['port'] = $ctx.BrainPort
            Save-BrainState -Path $ctx.BrainState -State $b2
            Say 'The brain is on. It starts with FreeDuet.' 'Green'
            if ($null -ne $state -and (Test-OurProcess -Entry $state.agent)) {
                $table = ConvertTo-StateTable -State $state
                $line = Start-BrainPart -Context $ctx -State $table -Map $ctx.EnvMap
                Say "  $line"
            } else { Say '  FreeDuet is not running; the next start runs it.' }
        }
        'off' {
            if ($null -ne $b) {
                $b2 = @{}; foreach ($p in $b.PSObject.Properties) { $b2[$p.Name] = $p.Value }
                $b2['enabled'] = $false
                Save-BrainState -Path $ctx.BrainState -State $b2
            }
            $line = Stop-BrainPart -Context $ctx -State $state -Map $ctx.EnvMap
            if ($line) { Say "  $line" }
            Say 'The brain is off. The model stays on disk; brain on turns it back on.' 'Green'
        }
    }
}

try {
    switch ($Command) {
        'setup'  { Invoke-Setup }
        'start'  { Invoke-Start }
        'stop'   { Invoke-Stop }
        'status' { Invoke-Status }
        'open'   { Invoke-Open }
        'login'  { Invoke-Login }
        'brain'  { Invoke-Brain }
    }
} catch {
    Write-Host "FreeDuet: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
