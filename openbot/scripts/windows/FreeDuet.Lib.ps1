# FreeDuet on Windows, with no Docker, no WSL and no Ubuntu (D294, docs/design/windows-native.md, section 15).
#
# The functions of the launcher (freeduet.ps1). Dot-sourcing this file runs nothing and changes nothing: the
# Pester tests (FreeDuet.Tests.ps1) load it the same way. It is written for Windows PowerShell 5.1, which is
# the one a person's PC has, and runs in PowerShell 7 as well.
#
# STATUS: written on a Linux machine where no PowerShell could be run. It first ran on a GitHub-hosted Windows
# runner (job "launcher end to end" of .github/workflows/windows-native-suite.yml).
#
# Three rules the code keeps, each one tried by a test:
#  - A secret is never printed and never put on a command line. Each child, and each tool the launcher runs
#    (Invoke-Tool), gets an environment built from an allowlist: the base names, plus only what that one needs
#    (Get-ServerEnv, Get-WorkerEnv, Get-AgentEnv for the services; DATABASE_URL, PGPASSWORD or TENANT_PACKAGE_DIR for
#    the tools that use them). The launcher's own variables are not copied. A database address in a tool's output
#    or in an error is shown without its password (Hide-Secrets).
#  - A process is stopped only when it is one the launcher started: its id AND its start time are in the state
#    file, so a reused id is not ours. What it started below that (found by the parent link) gets its start time
#    noted when it is found and checked again right before it is ended (Stop-Verified). No process is ever
#    stopped by its name.
#  - The data folder is the person's alone (decision 10 of the design document, section 14.6).

$script:DefaultPorts = @{ Server = 3001; Postgres = 5432; Agent = 4230; Computers = 4300 }

# The setting names a config file may hold, and the launcher parameter each one stands for.
$script:ConfigKeys = @('dataDir', 'postgresBin', 'pgvectorDir', 'bun', 'python', 'claude', 'appDist', 'serverPort', 'postgresPort', 'agentPort',
    'computers', 'computersPort',
    'llamaServer', 'llamaServerSha256', 'llamaServerMainline', 'llamaServerMainlineSha256', 'brainModel', 'brainPort', 'brainThreads', 'brainCatalog', 'brainProbeCatalog')

# Names every child may have from the launcher's own environment: where Windows keeps itself and the person's
# profile, and the program search path. Nothing here is a credential.
$script:BaseEnvNames = @(
    'PATH', 'PATHEXT', 'SystemRoot', 'windir', 'SystemDrive', 'COMSPEC', 'OS', 'USERNAME', 'USERDOMAIN',
    'COMPUTERNAME', 'USERPROFILE', 'HOMEDRIVE', 'HOMEPATH', 'APPDATA', 'LOCALAPPDATA', 'ProgramData',
    'ProgramFiles', 'ProgramFiles(x86)', 'ProgramW6432', 'CommonProgramFiles', 'CommonProgramFiles(x86)',
    'CommonProgramW6432', 'ALLUSERSPROFILE', 'PROCESSOR_ARCHITECTURE', 'NUMBER_OF_PROCESSORS', 'PSModulePath',
    # Windows PowerShell 5.1 tests whether it may run scripts by writing a file in TEMP; without it a tool run for the
    # launcher fell into constrained language mode on a runner (3 December 2026). Services get a TEMP of their own.
    'TEMP', 'TMP'
)

# ---------------------------------------------------------------------------------------------------------------
# Settings: parameters, then one config file, then what an earlier setup stored, then the defaults.
# ---------------------------------------------------------------------------------------------------------------

function Read-ConfigFile {
    # The one config file of tool locations: a JSON object whose keys are $script:ConfigKeys. No file is no settings.
    param([string]$Path)
    if (-not $Path) { return @{} }
    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { throw "The config file '$Path' does not exist." }
    $raw = [System.IO.File]::ReadAllText($Path)
    try { $parsed = $raw | ConvertFrom-Json } catch { throw "The config file '$Path' is not valid JSON ($($_.Exception.Message))." }
    $map = @{}
    if ($null -eq $parsed) { return $map }
    foreach ($property in $parsed.PSObject.Properties) {
        if ($script:ConfigKeys -notcontains $property.Name) {
            throw "The config file '$Path' names '$($property.Name)', which is not a setting. The settings are: $($script:ConfigKeys -join ', ')."
        }
        $map[$property.Name] = $property.Value
    }
    return $map
}

function Resolve-Setting {
    # The parameter if it was given, else the config file's value, else the fallback ($null for none).
    param($Parameter, $Config, [string]$Key, $Fallback = $null)
    if ($null -ne $Parameter -and "$Parameter" -ne '' -and "$Parameter" -ne '0') { return $Parameter }
    if ($Config.ContainsKey($Key) -and "$($Config[$Key])" -ne '') { return $Config[$Key] }
    return $Fallback
}

function Resolve-Port {
    # Parameter, config file, the port a setup stored, then the default. Refuses a value that is not a port.
    param([int]$Parameter, $Config, [string]$Key, $Stored, [int]$Default)
    $value = $Default
    if ($Parameter -gt 0) { $value = $Parameter }
    elseif ($Config.ContainsKey($Key) -and "$($Config[$Key])" -ne '') { $value = [int]$Config[$Key] }
    elseif ($Stored -and "$Stored" -match '^\d+$') { $value = [int]$Stored }
    if ($value -lt 1024 -or $value -gt 65535) { throw "$value is not a port this launcher will use (1024 to 65535)." }
    return $value
}

function Get-DefaultDataDir {
    if (-not $env:LOCALAPPDATA) { throw 'LOCALAPPDATA is not set, so there is no place for the data folder. Give -DataDir.' }
    return (Join-Path $env:LOCALAPPDATA 'FreeDuet')
}

# ---------------------------------------------------------------------------------------------------------------
# Ports. A busy port is refused with a sentence; nothing is ever stopped to free it.
# ---------------------------------------------------------------------------------------------------------------

function Test-PortFree {
    # Whether this machine's loopback can bind the port exclusively right now.
    param([int]$Port)
    $listener = $null
    try {
        $listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $Port)
        $listener.ExclusiveAddressUse = $true
        $listener.Start()
        return $true
    } catch {
        return $false
    } finally {
        if ($null -ne $listener) { try { $listener.Stop() } catch { } }
    }
}

function Get-PortHolder {
    # The name of the program that listens on the port, or $null when it cannot be told. Only reads.
    param([int]$Port)
    try {
        $connection = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction Stop | Select-Object -First 1
        if ($null -ne $connection) {
            $process = Get-Process -Id $connection.OwningProcess -ErrorAction SilentlyContinue
            if ($null -ne $process) { return $process.ProcessName }
        }
    } catch { }
    return $null
}

function Get-PortOwnerPid {
    # The ids of the processes that listen on the port (one per address it listens on), or nothing when it cannot be
    # told. Only reads.
    param([int]$Port)
    try {
        return @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction Stop | ForEach-Object { [int]$_.OwningProcess } | Sort-Object -Unique)
    } catch { }
    return @()
}

function Get-PortRefusal {
    # The sentence for a busy port: which port, for what, who has it if known, the likely cause, what to do.
    param([int]$Port, [string]$What, [string]$Parameter, [string]$Holder)
    $by = ''
    if ($Holder) { $by = " by '$Holder'" }
    return "Port $Port ($What) is already in use$by. The likely cause is another FreeDuet on this PC, for example the Docker version, or another program. The launcher does not stop it. Stop it, or use another port with -$Parameter."
}

function Assert-PortsFree {
    # $Wanted: @(@{ Port = 3001; What = '...'; Parameter = 'ServerPort' }, ...). Throws the first refusal.
    param($Wanted)
    foreach ($entry in $Wanted) {
        if (-not (Test-PortFree -Port $entry.Port)) {
            throw (Get-PortRefusal -Port $entry.Port -What $entry.What -Parameter $entry.Parameter -Holder (Get-PortHolder -Port $entry.Port))
        }
    }
}

function Read-PostmasterPid {
    # postmaster.pid: line 1 the process id, 2 the data folder, 4 the port. Returns @{ Pid; DataDir; Port } or $null.
    param([string]$Path)
    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { return $null }
    try { $lines = @(Get-Content -LiteralPath $Path -TotalCount 4) } catch { return $null }
    if ($lines.Count -lt 4 -or $lines[0] -notmatch '^\d+$' -or $lines[3] -notmatch '^\d+$') { return $null }
    return @{ Pid = [int]$lines[0]; DataDir = $lines[1]; Port = [int]$lines[3] }
}

function Test-PostmasterNames {
    # Whether a postmaster.pid says: this data folder, this port. Pure.
    param($Info, [string]$PgData, [int]$Port)
    if ($null -eq $Info) { return $false }
    if ($Info.Port -ne $Port) { return $false }
    # Postgres writes its folder with forward slashes on Windows (C:/Users/...), so both are read with backslashes.
    $written = ([string]$Info.DataDir).Replace('/', '\').TrimEnd('\')
    return $written.Equals($PgData.Replace('/', '\').TrimEnd('\'), [System.StringComparison]::OrdinalIgnoreCase)
}

function Test-PostgresOurs {
    # A Postgres on the port is ours only when OUR data folder's postmaster.pid names this port and a postgres process
    # with that id is running. One that merely answers (the Docker version's, or somebody else's) is not.
    param([string]$PgData, [int]$Port)
    $info = Read-PostmasterPid -Path (Join-Path $PgData 'postmaster.pid')
    if (-not (Test-PostmasterNames -Info $info -PgData $PgData -Port $Port)) { return $false }
    $process = Get-Process -Id $info.Pid -ErrorAction SilentlyContinue
    if (($null -eq $process) -or ($process.ProcessName -ne 'postgres')) { return $false }
    # The process that the file names must be the one that holds the port. When the system will not say who holds
    # it, the file and the process name are what there is.
    $owners = @(Get-PortOwnerPid -Port $Port)
    return (($owners.Count -eq 0) -or ($owners -contains $info.Pid))
}

# ---------------------------------------------------------------------------------------------------------------
# Secrets and the settings file.
# ---------------------------------------------------------------------------------------------------------------

function New-Secret {
    # Random bytes from the operating system's generator, as hex or base64 (what `openssl rand` writes in start.sh).
    param([int]$Bytes = 32, [ValidateSet('hex', 'base64')][string]$Encoding = 'hex')
    $buffer = New-Object byte[] $Bytes
    $generator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $generator.GetBytes($buffer) } finally { $generator.Dispose() }
    if ($Encoding -eq 'hex') { return (($buffer | ForEach-Object { $_.ToString('x2') }) -join '') }
    return [Convert]::ToBase64String($buffer)
}

# What scripts/start.sh and install.sh make on Linux, and which of it the native stack has a use for.
# SUPERVISOR_TOKEN (D310) is what every member's own computer token is made from (supervisor/src/computer-token.ts); it goes
# to the server and to the computers' supervisor and into no computer. Not here: COMPUTER_TOKEN, which belongs to the one
# shared computer of a deployment without a supervisor.
$script:SecretSpec = [ordered]@{
    POSTGRES_PASSWORD       = @(24, 'hex')    # the database's password; start.sh's new_database_password
    KEY_ENCRYPTION_KEY      = @(32, 'base64') # seals saved logins and connections; never replaced once made
    WORKER_SHARED_SECRET    = @(32, 'hex')    # the worker to the server's /internal/routines/run
    MANAGED_AGENT_TOKEN     = @(32, 'base64') # the server to agent-freeduet
    AGENT_TOOL_TOKEN        = @(32, 'base64') # agent-freeduet back to the server's tool route
    FREEDUET_LOCAL_KEY      = @(32, 'hex')    # the server's own model calls to agent-freeduet (/v1/messages)
    FREEDUET_INSTALL_SECRET = @(32, 'hex')    # tells the person's browser from anything else on loopback (D28)
    SUPERVISOR_TOKEN        = @(32, 'hex')    # the server to the computers' supervisor; each computer's token is made from it (D310)
    FREEDUET_CONNECTIONS_KEY = @(32, 'hex')   # seals a plan sign-in on agent-freeduet's data folder; goes to agent-freeduet only (D382)
    FREEDUET_LEARNING_KEY   = @(32, 'hex')    # the server to agent-freeduet, beside the agent token (D435, D442)
}

function Get-SecretNames { return @($script:SecretSpec.Keys) }

function Add-MissingSettings {
    # Fills what the settings map lacks: every secret above, and FREEDUET_INTELLIGENCE=off (D20, D65: the server
    # refuses a missing line). A value that is already there is the person's or an earlier setup's and is kept,
    # above all KEY_ENCRYPTION_KEY, which cannot be replaced without making what it sealed unreadable.
    # Returns the NAMES it made, never a value.
    param($Map)
    $made = New-Object System.Collections.ArrayList
    foreach ($name in $script:SecretSpec.Keys) {
        if ([string]::IsNullOrEmpty($Map[$name])) {
            $Map[$name] = New-Secret -Bytes $script:SecretSpec[$name][0] -Encoding $script:SecretSpec[$name][1]
            [void]$made.Add($name)
        }
    }
    if ([string]::IsNullOrEmpty($Map['FREEDUET_INTELLIGENCE'])) {
        $Map['FREEDUET_INTELLIGENCE'] = 'off'
        [void]$made.Add('FREEDUET_INTELLIGENCE')
    }
    return @($made)
}

function ConvertFrom-EnvText {
    # NAME=VALUE lines; blank lines and # comments are ignored; the last line for a name wins; one pair of quotes goes.
    param([string]$Text)
    $map = [ordered]@{}
    foreach ($line in ($Text -split "`r?`n")) {
        $trimmed = $line.Trim()
        if ($trimmed -eq '' -or $trimmed.StartsWith('#')) { continue }
        $at = $trimmed.IndexOf('=')
        if ($at -lt 1) { continue }
        $name = $trimmed.Substring(0, $at).Trim()
        if ($name -notmatch '^[A-Za-z_][A-Za-z0-9_]*$') { continue }
        $value = $trimmed.Substring($at + 1)
        if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'")))) {
            $value = $value.Substring(1, $value.Length - 2)
        }
        $map[$name] = $value
    }
    return $map
}

function ConvertTo-EnvText {
    param($Map)
    $lines = New-Object System.Collections.ArrayList
    foreach ($name in $Map.Keys) {
        if ($name -notmatch '^[A-Za-z_][A-Za-z0-9_]*$') { throw "'$name' is not a setting name." }
        $value = [string]$Map[$name]
        if ($value -match "[`r`n]") { throw "The value of $name has a line break, which a settings file cannot hold." }
        [void]$lines.Add("$name=$value")
    }
    return (($lines -join "`n") + "`n")
}

function Read-EnvFile {
    param([string]$Path)
    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { return [ordered]@{} }
    return (ConvertFrom-EnvText -Text ([System.IO.File]::ReadAllText($Path)))
}

function Get-Utf8NoBom { return (New-Object System.Text.UTF8Encoding($false)) }

# ---------------------------------------------------------------------------------------------------------------
# What each child gets. Built from an allowlist: a process never holds a secret it has no use for.
# ---------------------------------------------------------------------------------------------------------------

$script:ProxyEnvNames = @('HTTP_PROXY', 'HTTPS_PROXY', 'NO_PROXY', 'NODE_EXTRA_CA_CERTS', 'SSL_CERT_FILE', 'SSL_CERT_DIR')

function Add-ProxyEnv {
    # The proxy and certificate names a person behind a company proxy has set, given to the programs that reach the
    # internet (login, the members' CLI through agent-freeduet, the server, the worker), as claude_cli.PASSED_ENV does
    # for the CLI. One spelling per name: Windows does not tell them apart by case. A name that starts with ANTHROPIC_
    # is never one of them. Read from the launcher's own environment, so call it before the environment is replaced.
    param([hashtable]$Environment)
    foreach ($name in $script:ProxyEnvNames) {
        $value = [System.Environment]::GetEnvironmentVariable($name, 'Process')
        if ($value -and -not $name.StartsWith('ANTHROPIC_')) { $Environment[$name] = $value }
    }
    # Behind a proxy, Bun and Node would send the calls between our own parts (server to agent-freeduet, worker to
    # server) through it. So the loopback names are added to NO_PROXY, after the person's own entries, no duplicates.
    if ($Environment.ContainsKey('HTTP_PROXY') -or $Environment.ContainsKey('HTTPS_PROXY')) {
        $kept = New-Object System.Collections.Generic.List[string]
        foreach ($entry in ([string]$Environment['NO_PROXY'] -split ',')) { $t = $entry.Trim(); if ($t -and -not ($kept -contains $t)) { $kept.Add($t) } }
        foreach ($entry in '127.0.0.1', 'localhost', '::1') { if (-not ($kept -contains $entry)) { $kept.Add($entry) } }
        $Environment['NO_PROXY'] = ($kept -join ',')
    }
    return $Environment
}

# ---------------------------------------------------------------------------------------------------------------
# The person's language (FREEDUET_PERSON_LANGUAGE). The server accepts exactly the two-letter codes of
# server/src/dictation/languages.ts (DICTATION_LANGUAGES); a Pester test compares this list with that file.
# ---------------------------------------------------------------------------------------------------------------

$script:PersonLanguages = @(
    'en zh de es ru ko fr ja pt tr pl ca nl ar sv it id hi fi vi he uk el ms cs ro da hu ta no th ur hr bg lt la mi ml cy sk te fa lv bn sr az sl kn et mk br eu is hy ne mn bs kk sq sw gl mr pa si km sn yo so af oc ka be tg sd gu am yi lo uz fo ht ps tk nn mt sa lb my bo tl mg as tt ln ha ba jw su'.Split(' ')
)

function Resolve-PersonLanguage {
    # A two-letter code the server accepts, lower case, or $null. Windows says nb for Norwegian Bokmal and iw for Hebrew
    # in some places; the server's list has no and he.
    param([string]$Code)
    if ([string]::IsNullOrWhiteSpace($Code)) { return $null }
    $c = $Code.Trim().ToLowerInvariant()
    if ($c -eq 'nb') { $c = 'no' }
    if ($c -eq 'iw') { $c = 'he' }
    if ($script:PersonLanguages -contains $c) { return $c }
    return $null
}

function Get-UiLanguageCode {
    try { return (Get-UICulture).TwoLetterISOLanguageName } catch { return $null }
}

function Set-PersonLanguage {
    # setup only. -Explicit (the -Language parameter) wins and must be valid. Else an existing value is kept, and only
    # when there is none the Windows UI language is used, if the server accepts it; otherwise the line is left out.
    # Returns what it did: 'set', 'kept', 'detected', 'none'.
    param($Map, [string]$Explicit, [string]$Detected)
    if (-not [string]::IsNullOrWhiteSpace($Explicit)) {
        $code = Resolve-PersonLanguage -Code $Explicit
        if ($null -eq $code) { throw "'$Explicit' is not a language code FreeDuet accepts (two letters, such as it, en, de, fr, es)." }
        $Map['FREEDUET_PERSON_LANGUAGE'] = $code
        return 'set'
    }
    if (-not [string]::IsNullOrWhiteSpace($Map['FREEDUET_PERSON_LANGUAGE'])) { return 'kept' }
    $code = Resolve-PersonLanguage -Code $Detected
    if ($null -eq $code) { return 'none' }
    $Map['FREEDUET_PERSON_LANGUAGE'] = $code
    return 'detected'
}

function Get-ClaudeWorkDir {
    # The folder claude.exe is started in for `login` and the status probe: an empty folder of its own inside the data
    # folder, never the data folder itself, which holds freeduet.env. The CLI asks "Do you trust this folder?" about its
    # working directory and may read it, so it must hold nothing (found on a real PC, 3 December 2026).
    param([string]$DataDir)
    $dir = Join-Path $DataDir 'claude-login'
    if (-not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    # Emptied every time (only what is inside this one folder, which this function names itself): a file left there by an
    # earlier run, or put there by somebody, is not something the CLI should be asked to trust.
    Get-ChildItem -LiteralPath $dir -Force -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
    return $dir
}

function Get-ServerEnv {
    # The API server: the database, the vault key, its tokens, the app it serves, the address of agent-freeduet.
    # No computer is configured unless the settings say browser-only computers are on (D310: then the supervisor's address
    # and its secret), and FREEDUET_COMPUTERS=none tells the app's setup page so in words. FREEDUET_INTELLIGENCE is always what the settings file says, `off` from setup.
    param($Settings, $Map)
    $server = $Settings.ServerPort
    $agent = $Settings.AgentPort
    $base = "http://127.0.0.1:$($Settings.ServerPort)"
    $serverEnv = @{
        DATABASE_URL                  = (Get-DatabaseUrl -Settings $Settings -Map $Map)
        KEY_ENCRYPTION_KEY            = $Map['KEY_ENCRYPTION_KEY']
        PORT                          = "$server"
        SERVER_PORT                   = "$server"
        TENANT_PACKAGE_DIR            = (Join-Path $Settings.OpenbotRoot 'examples\freeduet')
        OPENBOT_SINGLE_USER           = 'true'
        OPENBOT_PUBLIC_URL            = "http://localhost:$server"
        TRUSTED_ORIGINS               = "http://localhost:$server,$base"
        SERVER_INTERNAL_URL           = $base
        APP_DIST_DIR                  = $Settings.AppDist
        COPILOTKIT_TELEMETRY_DISABLED = 'true'
        AGENT_STALL_TIMEOUT_MS        = '60000'
        FREEDUET_INTELLIGENCE         = $Map['FREEDUET_INTELLIGENCE']
        FREEDUET_ROUTER               = 'on'
        FREEDUET_PORT                 = "$agent"
        FREEDUET_MEMBER_TYPE          = 'remote-ag-ui'
        FREEDUET_COMPUTERS            = 'none'
        MANAGED_AGENT_AG_UI_URL       = "http://127.0.0.1:$agent/"
        MANAGED_AGENT_TOKEN           = $Map['MANAGED_AGENT_TOKEN']
        AGENT_TOOL_TOKEN              = $Map['AGENT_TOOL_TOKEN']
        AGENT_ENDPOINT_ALLOWED_HOSTS  = "127.0.0.1:$agent"
        BOT_PROVIDER                  = 'anthropic'
        ANTHROPIC_BASE_URL            = "http://127.0.0.1:$agent"
        ANTHROPIC_API_KEY             = $Map['FREEDUET_LOCAL_KEY']
        FREEDUET_INSTALL_SECRET       = $Map['FREEDUET_INSTALL_SECRET']
        FREEDUET_LEARNING_KEY         = $Map['FREEDUET_LEARNING_KEY']   # D435, D442: the server and agent-freeduet only
        WORKER_SHARED_SECRET          = $Map['WORKER_SHARED_SECRET']
        TEMP                          = $Settings.TempDir
        TMP                           = $Settings.TempDir
    }
    # D310: with browser-only computers the server is pointed at the launcher's supervisor, as it is at the Docker one,
    # and tells the app so in words. Every other case is as it was: no computer, and it says so.
    if (Test-ComputersEnabled -Settings $Settings) {
        $serverEnv['FREEDUET_COMPUTERS'] = 'browser-only'
        $serverEnv['COMPUTER_SUPERVISOR_URL'] = "http://127.0.0.1:$($Settings.ComputersPort)"
        $serverEnv['SUPERVISOR_TOKEN'] = $Map['SUPERVISOR_TOKEN']
    }
    # As on Linux, only the server reads it (the agent gets the language with every run). A value the server would refuse
    # is not passed, so a hand-edited line cannot stop the server from starting.
    $language = Resolve-PersonLanguage -Code ([string]$Map['FREEDUET_PERSON_LANGUAGE'])
    if ($null -ne $language) { $serverEnv['FREEDUET_PERSON_LANGUAGE'] = $language }
    return (Add-ProxyEnv -Environment $serverEnv)
}

function Get-WorkerEnv {
    param($Settings, $Map)
    return (Add-ProxyEnv -Environment @{
        DATABASE_URL         = (Get-DatabaseUrl -Settings $Settings -Map $Map)
        SERVER_INTERNAL_URL  = "http://127.0.0.1:$($Settings.ServerPort)"
        WORKER_SHARED_SECRET = $Map['WORKER_SHARED_SECRET']
        TEMP                 = $Settings.TempDir
        TMP                  = $Settings.TempDir
    })
}

function Get-AgentEnv {
    # agent-freeduet: what docker-compose.yml gives it, and nothing else. No database address, no vault key.
    # CLAUDE_CONFIG_DIR is the CLI's own folder inside the data folder (decision 5 of the design document):
    # the person's own Claude Code settings are never used or read. PYTHONUTF8=1 is decision 9.
    param($Settings, $Map)
    $environment = @{
        MANAGED_AGENT_TOKEN       = $Map['MANAGED_AGENT_TOKEN']
        OPENBOT_TOOL_URL          = "http://127.0.0.1:$($Settings.ServerPort)/api/agent-tools/call"
        AGENT_TOOL_TOKEN          = $Map['AGENT_TOOL_TOKEN']
        FREEDUET_LOCAL_KEY        = $Map['FREEDUET_LOCAL_KEY']
        FREEDUET_CONNECTIONS_KEY  = $Map['FREEDUET_CONNECTIONS_KEY']   # D382: this service only
        FREEDUET_LEARNING_KEY     = $Map['FREEDUET_LEARNING_KEY']       # D435
        FREEDUET_AGENTS_FILE      = (Join-Path $Settings.OpenbotRoot 'examples\freeduet\agents.yaml')
        FREEDUET_ENGINES_FILE     = (Join-Path $Settings.DataDir 'engines.yaml')
        FREEDUET_DATA_DIR         = (Join-Path $Settings.DataDir 'agent-data')
        CLAUDE_CONFIG_DIR         = (Join-Path $Settings.DataDir 'claude')
        PYTHONUTF8                = '1'
        PYTHONDONTWRITEBYTECODE   = '1'
        PYTHONUNBUFFERED          = '1'
        TEMP                      = $Settings.TempDir
        TMP                       = $Settings.TempDir
    }
    if ($Settings.Claude) { $environment['CLAUDE_BIN'] = $Settings.Claude }
    if ($Map['FREEDUET_SEARCH_EARLIER']) { $environment['FREEDUET_SEARCH_EARLIER'] = $Map['FREEDUET_SEARCH_EARLIER'] }   # D463
    return (Add-ProxyEnv -Environment $environment)
}

# ---------------------------------------------------------------------------------------------------------------
# The members' browser-only computers (D310, docs/design/windows-native.md, section 17).
# ---------------------------------------------------------------------------------------------------------------

function Get-BrowserCandidates {
    # The standard folders of one browser, in the order Playwright's channels look in them (the computer launches the
    # browser through that channel, so the check says what the computer will find). $Suffix is the path below a folder.
    param([string]$Suffix, [hashtable]$Environment = $null)
    if ($null -eq $Environment) {
        $Environment = @{}
        foreach ($name in 'LOCALAPPDATA', 'ProgramFiles', 'ProgramFiles(x86)', 'HOMEDRIVE') { $Environment[$name] = [System.Environment]::GetEnvironmentVariable($name) }
    }
    $prefixes = @($Environment['LOCALAPPDATA'], $Environment['ProgramFiles'], $Environment['ProgramFiles(x86)'])
    if ($Environment['HOMEDRIVE']) {
        $prefixes += (Join-Path $Environment['HOMEDRIVE'] 'Program Files')
        $prefixes += (Join-Path $Environment['HOMEDRIVE'] 'Program Files (x86)')
    }
    return @($prefixes | Where-Object { $_ } | ForEach-Object { Join-Path $_ $Suffix })
}

function Get-ChromeCandidates {
    # Where Google Chrome is looked for: the same standard folders as scripts/start-local-chrome-computer.ts
    # (chromeExecutableCandidates) and Playwright's own "chrome" channel.
    param([hashtable]$Environment = $null)
    return @(Get-BrowserCandidates -Suffix 'Google\Chrome\Application\chrome.exe' -Environment $Environment)
}

function Get-EdgeCandidates {
    # Where Microsoft Edge is looked for (D314): Playwright's own "msedge" channel and start-local-chrome-computer.ts
    # (browserExecutableCandidates). Only these folders: the registry's App Paths entry is NOT read, because the
    # computer would not find an Edge that only the registry knows, and the check must say what the computer will find.
    param([hashtable]$Environment = $null)
    return @(Get-BrowserCandidates -Suffix 'Microsoft\Edge\Application\msedge.exe' -Environment $Environment)
}

function Test-ChromeInstalled {
    param([string[]]$Candidates = $null)
    if ($null -eq $Candidates) { $Candidates = Get-ChromeCandidates }
    foreach ($path in $Candidates) { if (Test-Path -LiteralPath $path -PathType Leaf) { return $true } }
    return $false
}

function Test-EdgeInstalled {
    param([string[]]$Candidates = $null)
    if ($null -eq $Candidates) { $Candidates = Get-EdgeCandidates }
    foreach ($path in $Candidates) { if (Test-Path -LiteralPath $path -PathType Leaf) { return $true } }
    return $false
}

function Get-LocalBrowser {
    # Which browser the members' computers use (D314): Google Chrome whenever it is installed, otherwise Microsoft Edge,
    # otherwise none ($null). Never downloads or installs anything. The two lists can be given for the tests.
    param([string[]]$ChromeCandidates = $null, [string[]]$EdgeCandidates = $null)
    if (Test-ChromeInstalled -Candidates $ChromeCandidates) { return 'chrome' }
    if (Test-EdgeInstalled -Candidates $EdgeCandidates) { return 'msedge' }
    return $null
}

function Get-BrowserName {
    param([string]$Browser)
    if ($Browser -eq 'msedge') { return 'Microsoft Edge' }
    return 'Google Chrome'
}

function Get-ComputersPlan {
    # Whether the members get browser-only computers on this PC, and if not, why. `auto` (the default) turns them on when
    # what they need is there: Google Chrome, or Microsoft Edge when Chrome is missing (D314), in a standard folder and the
    # packages of agent-computer (bun install in its folder). `off` is the person's choice. Nothing is installed or
    # downloaded here. Chrome is first whenever it is there.
    param([string]$Mode, [bool]$ChromeFound, [bool]$PackagesFound, [string]$ComputerDir, [bool]$EdgeFound = $false)
    if ([string]::IsNullOrWhiteSpace($Mode)) { $Mode = 'auto' }
    $Mode = $Mode.Trim().ToLowerInvariant()
    if ($Mode -notin 'auto', 'off') { throw "computers must be auto or off (got '$Mode')." }
    if ($Mode -eq 'off') { return [pscustomobject]@{ Enabled = $false; Reason = 'turned off (computers: off)'; Browser = '' } }
    if (-not $PackagesFound) { return [pscustomobject]@{ Enabled = $false; Reason = "the computer's packages are not installed (run: bun install, in '$ComputerDir')"; Browser = '' } }
    if (-not $ChromeFound -and -not $EdgeFound) { return [pscustomobject]@{ Enabled = $false; Reason = 'neither Google Chrome nor Microsoft Edge was found in its standard folders (install Google Chrome from google.com/chrome; Edge is used when Chrome is missing)'; Browser = '' } }
    $browser = 'chrome'
    if (-not $ChromeFound) { $browser = 'msedge' }
    return [pscustomobject]@{ Enabled = $true; Reason = ''; Browser = $browser }
}

function Test-ComputersEnabled {
    param($Settings)
    return ($null -ne $Settings.Computers -and [bool]$Settings.Computers.Enabled)
}

function Get-ComputersEnv {
    # The computers' supervisor (supervisor/src/native.ts): loopback only, the secret every member's own token is made from,
    # and the folders it works in, all inside the data folder. It starts a member's computer only when asked, in a job
    # object, and stops it when it is idle. No database address, no vault key, no model key.
    param($Settings, $Map)
    $environment = @{
        PORT                  = "$($Settings.ComputersPort)"
        SUPERVISOR_TOKEN      = $Map['SUPERVISOR_TOKEN']
        COMPUTER_NAMESPACE    = 'freeduet'
        FREEDUET_COMPUTERS_DIR = (Join-Path $Settings.DataDir 'computers')
        AGENT_COMPUTER_DIR    = (Join-Path $Settings.OpenbotRoot 'agent-computer')
        TEMP                  = $Settings.TempDir
        TMP                   = $Settings.TempDir
    }
    # Which browser the computers drive (chrome or msedge, D314); the computer refuses any other value.
    if ($null -ne $Settings.Computers -and $Settings.Computers.PSObject.Properties['Browser'] -and $Settings.Computers.Browser) { $environment['COMPUTER_LOCAL_BROWSER'] = [string]$Settings.Computers.Browser }
    if ($Map['COMPUTER_IDLE_STOP_MINUTES']) { $environment['COMPUTER_IDLE_STOP_MINUTES'] = $Map['COMPUTER_IDLE_STOP_MINUTES'] }
    return $environment
}

function Get-DatabaseUrl {
    param($Settings, $Map)
    return "postgres://openbot:$($Map['POSTGRES_PASSWORD'])@127.0.0.1:$($Settings.PostgresPort)/openbot"
}

# ---------------------------------------------------------------------------------------------------------------
# Starting and stopping processes.
# ---------------------------------------------------------------------------------------------------------------

function Format-Arg {
    # One command-line argument for Start-Process, which joins them with spaces and quotes nothing.
    param([string]$Argument)
    if ($Argument -match '[\s"]') { return ('"' + ($Argument -replace '"', '\"') + '"') }
    return $Argument
}

function Start-Child {
    # Starts a hidden child with its own environment: the base names above, then $Environment, nothing else. The
    # launcher's own environment is put back afterwards. Output goes to two log files, never to a pipe (a pipe
    # held by a daemon made the first spike hang 36 minutes, section 12 of the design document).
    param([string]$Exe, [string[]]$ArgumentList, [string]$WorkingDirectory, [hashtable]$Environment, [string]$OutLog, [string]$ErrLog)
    $process = $null
    $saved = Enter-ChildEnvironment -Environment $Environment
    try {
        $quoted = @($ArgumentList | ForEach-Object { Format-Arg -Argument $_ })
        $process = Start-Process -FilePath $Exe -ArgumentList $quoted -WorkingDirectory $WorkingDirectory `
            -RedirectStandardOutput $OutLog -RedirectStandardError $ErrLog -PassThru -WindowStyle Hidden
    } finally {
        Exit-ChildEnvironment -Saved $saved
    }
    return $process
}

function Enter-ChildEnvironment {
    # Replaces the launcher's own environment, for the moment, with the base names and $Environment, and returns what
    # was there so Exit-ChildEnvironment can put it back. Start-Child and Invoke-Tool both use it: no program the
    # launcher runs sees a variable of the person's shell (a Claude token or an API key, say) that it was not given.
    param([hashtable]$Environment)
    $saved = [System.Environment]::GetEnvironmentVariables('Process')
    foreach ($name in @($saved.Keys)) {
        if ($script:BaseEnvNames -notcontains $name) { [System.Environment]::SetEnvironmentVariable($name, $null, 'Process') }
    }
    foreach ($name in $Environment.Keys) { [System.Environment]::SetEnvironmentVariable($name, [string]$Environment[$name], 'Process') }
    return $saved
}

function Exit-ChildEnvironment {
    param($Saved)
    foreach ($name in @([System.Environment]::GetEnvironmentVariables('Process').Keys)) {
        [System.Environment]::SetEnvironmentVariable($name, $null, 'Process')
    }
    foreach ($name in @($Saved.Keys)) { [System.Environment]::SetEnvironmentVariable($name, [string]$Saved[$name], 'Process') }
}

function Hide-Secrets {
    # A database address with its password is shown without it. Applied to every line a tool printed.
    param([string]$Text)
    return ($Text -replace '(postgres(?:ql)?://[^:/@\s]+:)[^@\s]+@', '${1}***@')
}

function Invoke-Tool {
    # Runs a program to the end; returns @{ Code; Output }. Its environment is the base names and $Environment, nothing
    # else (the same allowlist as Start-Child). Every tool the launcher runs (bun for the migrations, the access-list
    # check and the app build, psql, createdb, initdb, python, icacls, taskkill) needs only those and what each caller
    # gives it (DATABASE_URL, PGPASSWORD, TENANT_PACKAGE_DIR). Output has database passwords hidden.
    param([string]$Exe, [string[]]$ArgumentList, [hashtable]$Environment = @{}, [string]$WorkingDirectory = '')
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    $saved = $null
    $pushed = $false
    try {
        $saved = Enter-ChildEnvironment -Environment $Environment
        if ($WorkingDirectory) { Push-Location -LiteralPath $WorkingDirectory; $pushed = $true }
        $lines = & $Exe @ArgumentList 2>&1 | ForEach-Object { "$_" }
        $code = $LASTEXITCODE
    } catch {
        $lines = @($_.Exception.Message)
        $code = 127
    } finally {
        if ($pushed) { Pop-Location }
        $ErrorActionPreference = $previous
        if ($null -ne $saved) { Exit-ChildEnvironment -Saved $saved }
    }
    return @{ Code = $code; Output = (Hide-Secrets -Text (($lines | Out-String).Trim())) }
}

function Get-ProcessIdentity {
    # What makes a process THIS one and not a later one with the same id: its id and its start time.
    param($Process)
    return @{ pid = $Process.Id; started = $Process.StartTime.ToFileTimeUtc() }
}

function Test-OurProcess {
    # True only when a process with this id is running and started at the recorded time.
    param($Entry)
    if ($null -eq $Entry) { return $false }
    $process = Get-Process -Id ([int]$Entry.pid) -ErrorAction SilentlyContinue
    if ($null -eq $process) { return $false }
    try { return ($process.StartTime.ToFileTimeUtc() -eq [long]$Entry.started) } catch { return $false }
}

function Get-DescendantIds {
    # Every process below $RootId, from one read of the process table: a child is counted only when it started
    # after its parent did, so a parent id that Windows has given to a newer process is not followed.
    # $RootStarted is the start time recorded for the root. It is what the children are compared with when the root has
    # already exited: a process that kept the id of its own, long gone, parent is older than our root and is not ours.
    # Nothing is returned when the root's start time is unknown, or when its id now belongs to another process.
    # Start times are compared as UTC file times, so the hour that repeats when summer time ends changes nothing.
    param([int]$RootId, [long]$RootStarted = 0)
    $all = @(Get-CimInstance Win32_Process -Property ProcessId, ParentProcessId, CreationDate)
    $children = @{}
    $created = @{}
    $stamps = @{}
    foreach ($row in $all) {
        $parent = [int]$row.ParentProcessId
        if (-not $children.ContainsKey($parent)) { $children[$parent] = New-Object System.Collections.ArrayList }
        [void]$children[$parent].Add($row)
        $created[[int]$row.ProcessId] = $row.CreationDate
        if ($null -ne $row.CreationDate) { $stamps[[int]$row.ProcessId] = ([datetime]$row.CreationDate).ToFileTimeUtc() }
    }
    if (-not $stamps.ContainsKey($RootId)) {
        if ($RootStarted -le 0) { return @() }
        $stamps[$RootId] = $RootStarted
    } elseif ($RootStarted -gt 0 -and [math]::Abs($stamps[$RootId] - $RootStarted) -gt 10000) {
        return @()
    }
    $found = New-Object System.Collections.Generic.HashSet[int]
    $queue = New-Object System.Collections.Queue
    $queue.Enqueue($RootId)
    while ($queue.Count -gt 0) {
        $id = [int]$queue.Dequeue()
        if (-not $children.ContainsKey($id)) { continue }
        foreach ($row in $children[$id]) {
            $childId = [int]$row.ProcessId
            if ($childId -ne $RootId -and $stamps.ContainsKey($childId) -and $stamps[$childId] -ge $stamps[$id] -and $found.Add($childId)) { $queue.Enqueue($childId) }
        }
    }
    $script:LastCreated = $created
    return @($found)
}

function Get-DescendantRecords {
    # The processes below $RootId, each with its id and start time, parents before children. The start time is the
    # CreationDate of the same read of the process table that found the process, not a second lookup that could meet
    # a newer process with a reused id.
    param([int]$RootId, [long]$RootStarted = 0)
    $records = @()
    foreach ($id in @(Get-DescendantIds -RootId $RootId -RootStarted $RootStarted)) {
        try { $records += @{ pid = $id; started = ([datetime]$script:LastCreated[$id]).ToFileTimeUtc() } } catch { }
    }
    return $records
}

function Stop-Verified {
    # Ends one process, only if it still has the id AND the start time that were recorded. True when it was ended.
    param([int]$ProcessId, [long]$Started)
    $process = Get-Process -Id $ProcessId -ErrorAction SilentlyContinue
    if ($null -eq $process) { return $false }
    # The recorded time may come from the process table (microseconds) and this one from the process (100 ns), so
    # they are compared to a millisecond; a reused id starts far later than that.
    try { if ([math]::Abs($process.StartTime.ToFileTimeUtc() - $Started) -gt 10000) { return $false } } catch { return $false }
    Stop-Process -Id $ProcessId -Force -ErrorAction SilentlyContinue
    return $true
}

function Stop-OurTree {
    # Ends a process of ours and everything below it. Each process, the root and every one below it, is checked
    # against its recorded id and start time right before it is ended; nothing else is touched. The ones below are
    # read from the process table before the root goes (children first), and read again in case one started
    # meanwhile. The root can be gone by then, so its recorded start time goes with its id.
    # A Job Object could not be used: a job has a name only while a handle to it is open, and the launcher is gone long
    # before `stop` runs.
    param($Entry)
    if (-not (Test-OurProcess -Entry $Entry)) { return }
    for ($pass = 1; $pass -le 3; $pass++) {
        $below = @(Get-DescendantRecords -RootId ([int]$Entry.pid) -RootStarted ([long]$Entry.started))
        if ($below.Count -eq 0) { break }
        for ($i = $below.Count - 1; $i -ge 0; $i--) { $null = Stop-Verified -ProcessId $below[$i].pid -Started $below[$i].started }
        Start-Sleep -Milliseconds 200
    }
    $null = Stop-Verified -ProcessId ([int]$Entry.pid) -Started ([long]$Entry.started)
}

function Read-State {
    param([string]$Path)
    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { return $null }
    try { return ([System.IO.File]::ReadAllText($Path) | ConvertFrom-Json) } catch { return $null }
}

function Save-State {
    param([string]$Path, $State)
    [System.IO.File]::WriteAllText($Path, ($State | ConvertTo-Json -Depth 5), (Get-Utf8NoBom))
}

# ---------------------------------------------------------------------------------------------------------------
# HTTP on loopback, with no system proxy.
# ---------------------------------------------------------------------------------------------------------------

function Get-Http {
    # A GET (or a POST with a body) to a loopback URL. Returns @{ Code; Body }; Code is 0 when nothing answered.
    param([string]$Url, [int]$TimeoutSeconds = 5, [string]$Method = 'GET', [hashtable]$Headers = @{}, $Body = $null)
    try {
        $request = [System.Net.HttpWebRequest]::Create($Url)
        $request.Method = $Method
        $request.Proxy = $null
        $request.Timeout = $TimeoutSeconds * 1000
        foreach ($name in $Headers.Keys) { $request.Headers.Add($name, [string]$Headers[$name]) }
        if ($null -ne $Body) {
            $bytes = (Get-Utf8NoBom).GetBytes($Body)
            $request.ContentType = 'application/json'
            $request.ContentLength = $bytes.Length
            $stream = $request.GetRequestStream()
            try { $stream.Write($bytes, 0, $bytes.Length) } finally { $stream.Dispose() }
        } elseif ($Method -eq 'POST') {
            $request.ContentLength = 0
        }
        $response = $request.GetResponse()
    } catch [System.Net.WebException] {
        $response = $_.Exception.Response
        if ($null -eq $response) { return @{ Code = 0; Body = '' } }
    } catch {
        return @{ Code = 0; Body = '' }
    }
    try {
        $reader = New-Object System.IO.StreamReader($response.GetResponseStream(), [System.Text.Encoding]::UTF8)
        try { $text = $reader.ReadToEnd() } finally { $reader.Dispose() }
        return @{ Code = [int]$response.StatusCode; Body = $text }
    } finally {
        $response.Close()
    }
}

function Wait-Http {
    # Waits for a URL to answer with 200. Returns the seconds it took, or -1.
    param([string]$Url, [int]$Seconds = 90, $Process = $null)
    for ($i = 1; $i -le $Seconds; $i++) {
        if ($null -ne $Process -and $Process.HasExited) { return -1 }
        $answer = Get-Http -Url $Url -TimeoutSeconds 3
        if ($answer.Code -eq 200) { return $i }
        Start-Sleep -Seconds 1
    }
    return -1
}

# ---------------------------------------------------------------------------------------------------------------
# Access lists (decision 10). One implementation: isOwnerOnlyAcl in server/src/freeduet/adopt/backup.ts, which the
# backup uses too, called through scripts/windows/acl-check.ts.
# ---------------------------------------------------------------------------------------------------------------

function Get-CurrentUserSid { return [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value }

function Invoke-AclCheck {
    # $Mode: 'folder' (inherited entries of the person, the system and Administrators are fine), 'file' (the same
    # rule, for a file inside such a folder), 'strict' (protected, no inherited entry: the backup's rule), or
    # 'restrict' (icacls /inheritance:r with the backup's grant, then the strict rule). Returns @{ Ok; Output }.
    param([string]$Bun, [string]$OpenbotRoot, [string]$Mode, [string]$Path)
    $script = Join-Path $OpenbotRoot 'scripts\windows\acl-check.ts'
    $result = Invoke-Tool -Exe $Bun -ArgumentList @('--no-env-file', $script, $Mode, $Path) -WorkingDirectory $OpenbotRoot
    return @{ Ok = ($result.Code -eq 0); Output = $result.Output; Code = $result.Code }
}

function Get-AclRefusal {
    param([string]$Path, [string]$Output)
    return "The folder '$Path' can be read by somebody besides you, the system and the Administrators group, so FreeDuet will not keep its keys there. Detail: $Output. Give -DataDir a folder under your own profile, or remove the other entries from this folder's access list."
}

# ---------------------------------------------------------------------------------------------------------------
# Writing files that hold secrets.
# ---------------------------------------------------------------------------------------------------------------

function Write-SecretFile {
    # The file is created empty, made owner-only, and only then given its text; then it replaces the old one. So the
    # secrets are never in a file that somebody else's entry could read, not even for a moment (the backup's order).
    param([string]$Path, [string]$Text, [string]$Bun, [string]$OpenbotRoot)
    $temp = "$Path.new"
    if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Force }
    try {
        [System.IO.File]::WriteAllBytes($temp, (New-Object byte[] 0))
        $restricted = Invoke-AclCheck -Bun $Bun -OpenbotRoot $OpenbotRoot -Mode 'restrict' -Path $temp
        if (-not $restricted.Ok) { throw "Could not make '$Path' readable by you alone ($($restricted.Output))." }
        [System.IO.File]::WriteAllText($temp, $Text, (Get-Utf8NoBom))
        Move-Item -LiteralPath $temp -Destination $Path -Force
    } finally {
        # Whatever went wrong, no half-made file with secrets in it is left behind.
        if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Force -ErrorAction SilentlyContinue }
    }
}

function Format-Mb {
    param([long]$Bytes)
    return ('{0} MB' -f [math]::Round($Bytes / 1MB))
}

# ---------------------------------------------------------------------------------------------------------------
# The local brain (D298, docs/design/windows-native.md, section 16): a model that runs on this PC through llama-server
# (PrismML's llama.cpp fork), reached over loopback only. Optional; never started or downloaded without the person's
# command; offered only to a PC with at least 16 GB of RAM.
# ---------------------------------------------------------------------------------------------------------------

# 16 GB as the disk-and-memory makers count it (decimal): a "16 GB" PC reports about 15.4 to 16.9 GiB of usable memory in
# CIM, which is 16.5 to 18.1 billion bytes, so a decimal 16,000,000,000 admits every 16 GB machine and no 12 GB one.
$script:BrainMinRamBytes = [int64]16000000000
# D312: from 32 GB (decimal, same reasoning: a "32 GB" PC reports about 33.5 to 34.4 billion bytes) the first brain is
# LFM2.5-24B-A2B (a 14.5 GB file); from 16 GB up to there it is Bonsai-2-27B (5.9 GB); below 16 GB there is none.
$script:BrainLfmMinRamBytes = [int64]32000000000
$script:BrainModels = @('auto', 'lfm', 'bonsai')
$script:BrainEngines = @('fork', 'mainline')
$script:BrainDefaultPort = 8190
# The ports agent-freeduet's own card check refuses for a local engine (engine_panel.py, _REFUSED_LOCAL_PORTS).
$script:BrainRefusedPorts = @(2375, 2376, 3001, 3010, 3101, 3110, 4230, 4231, 4300, 4500, 5432)
$script:BrainActions = @('status', 'install', 'verify', 'probe', 'on', 'off')

function Resolve-BrainAction {
    # `freeduet.ps1 brain <action>`; no action is status.
    param([string]$Action)
    if ([string]::IsNullOrWhiteSpace($Action)) { return 'status' }
    $a = $Action.Trim().ToLowerInvariant()
    if ($script:BrainActions -notcontains $a) { throw "'$Action' is not a brain command. Use: brain $($script:BrainActions -join ' | brain ')." }
    return $a
}

function Test-BrainRam {
    param([int64]$Bytes)
    return ($Bytes -ge $script:BrainMinRamBytes)
}

function Resolve-BrainModel {
    # D312: which of the two shipped models. The person's own word (-BrainModel lfm or bonsai, or brainModel in the config)
    # wins over the memory; 'auto' or nothing chooses by memory: 32 GB or more is lfm, 16 to 31 GB is bonsai, less is $null
    # (no brain). Anything else is refused with the list.
    param($Bytes, [string]$Override)
    $o = ''
    if (-not [string]::IsNullOrWhiteSpace($Override)) { $o = $Override.Trim().ToLowerInvariant() }
    if ($o -ne '' -and $script:BrainModels -notcontains $o) { throw "'$Override' is not a brain model. Use: $($script:BrainModels -join ', ')." }
    if ($o -eq 'lfm' -or $o -eq 'bonsai') { return $o }
    if ($null -eq $Bytes) { return $null }
    if ([int64]$Bytes -ge $script:BrainLfmMinRamBytes) { return 'lfm' }
    if ([int64]$Bytes -ge $script:BrainMinRamBytes) { return 'bonsai' }
    return $null
}

function Get-BrainModelMinRam {
    param([string]$Model)
    if ($Model -eq 'lfm') { return $script:BrainLfmMinRamBytes }
    return $script:BrainMinRamBytes
}

function Get-BrainLicenceSentence {
    # The one plain sentence the offer carries for LFM2.5 (D312); nothing for Bonsai (Apache-2.0, no limit found).
    param([string]$Model)
    if ($Model -ne 'lfm') { return '' }
    return 'Its licence (LFM Open License v1.0) does not allow commercial use by a company with annual revenue of 10 million US dollars or more; to use Bonsai-2-27B instead, run brain install -BrainModel bonsai.'
}

function Get-PhysicalRamBytes {
    # The installed memory, from CIM. $null when it cannot be read.
    try { return [int64](Get-CimInstance Win32_ComputerSystem -ErrorAction Stop).TotalPhysicalMemory } catch { return $null }
}

function Get-PhysicalCoreCount {
    # Physical cores, not logical ones: measured on a 16-core CPU, 16 threads gave 7.8 tokens/s and 32 gave 2.1.
    try {
        $sum = 0
        foreach ($cpu in @(Get-CimInstance Win32_Processor -ErrorAction Stop)) { $sum += [int]$cpu.NumberOfCores }
        if ($sum -ge 1) { return $sum }
    } catch { }
    return $null
}

function Resolve-BrainThreads {
    # The person's number if given, else the physical cores; at least 1. If the cores cannot be read, half the
    # logical processors (a common two-per-core PC), at least 1.
    param([int]$Override, $Cores, [int]$Logical)
    if ($Override -gt 0) { return $Override }
    if ($null -ne $Cores -and [int]$Cores -ge 1) { return [int]$Cores }
    return [math]::Max(1, [int][math]::Floor($Logical / 2))
}

function Test-BrainPortAllowed {
    # $null when the port is fine, else the reason, in a sentence. The brain's port must not be one of FreeDuet's own
    # (the three the launcher uses, or the list agent-freeduet refuses for a local engine), or the card would be refused.
    param([int]$Port, [int[]]$Own = @())
    if ($Port -lt 1024 -or $Port -gt 65535) { return "$Port is not a port this launcher will use (1024 to 65535)." }
    if ($script:BrainRefusedPorts -contains $Port -or $Own -contains $Port) { return "Port $Port is one of FreeDuet's own, so the local brain cannot use it. Use another with -BrainPort." }
    return $null
}

function Get-BrainCatalog {
    # The pinned model: a JSON file (brain-model.json next to the launcher, or the person's own with -BrainCatalog).
    # Every field is checked, so a bad file is refused and nothing is downloaded.
    param([string]$Path)
    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { throw "The model catalogue '$Path' does not exist." }
    try { $c = [System.IO.File]::ReadAllText($Path) | ConvertFrom-Json } catch { throw "The model catalogue '$Path' is not valid JSON." }
    foreach ($key in 'name', 'alias', 'file', 'url', 'sha256', 'size') {
        if ($null -eq $c.$key -or "$($c.$key)" -eq '') { throw "The model catalogue '$Path' has no '$key'." }
    }
    if ($c.sha256 -notmatch '^[0-9a-f]{64}$') { throw "The model catalogue's sha256 must be 64 lower-case hex digits." }
    if ($c.file -notmatch '^[A-Za-z0-9._-]+$' -or $c.file -like '*..*') { throw "The model catalogue's file name '$($c.file)' is not a plain file name." }
    if ($c.alias -notmatch '^[A-Za-z0-9][A-Za-z0-9._-]{0,60}$') { throw "The model catalogue's alias is not a plain name." }
    # https, or plain http to this PC's own loopback (a test server); never plain http to anywhere else.
    if ($c.url -notmatch '^https://' -and $c.url -notmatch '^http://(127\.0\.0\.1|localhost)(:\d+)?/') { throw 'The model catalogue must name an https address.' }
    if ([int64]$c.size -lt 1) { throw "The model catalogue's size is not a size." }
    # D312: which llama-server it needs. Not given means the fork (the first catalogue, and a person's own, never had it).
    $engine = 'fork'
    if ($null -ne $c.engine -and "$($c.engine)" -ne '') { $engine = "$($c.engine)" }
    if ($script:BrainEngines -notcontains $engine) { throw "The model catalogue's engine must be one of: $($script:BrainEngines -join ', ')." }
    return [pscustomobject]@{ Name = [string]$c.name; Alias = [string]$c.alias; File = [string]$c.file; Url = [string]$c.url; Sha256 = [string]$c.sha256; Size = [int64]$c.size; Engine = $engine }
}

function Get-FileSha256 {
    # Streamed: the model is 6 GB.
    param([string]$Path)
    $sha = [System.Security.Cryptography.SHA256]::Create()
    $stream = [System.IO.File]::OpenRead($Path)
    try { return (([BitConverter]::ToString($sha.ComputeHash($stream))) -replace '-', '').ToLowerInvariant() }
    finally { $stream.Dispose(); $sha.Dispose() }
}

function Assert-BrainFile {
    # The file must be exactly the pinned size and SHA-256. A file that is not is REMOVED and refused (fail closed): it
    # is never loaded and never kept for a later start. Returns the hash.
    param([string]$Path, [string]$Sha256, [int64]$Size)
    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { throw "The model file '$Path' is missing." }
    $actualSize = (Get-Item -LiteralPath $Path).Length
    if ($actualSize -ne $Size) {
        Remove-Item -LiteralPath $Path -Force -ErrorAction SilentlyContinue
        throw "The model file was $actualSize bytes, not the pinned $Size, so it was removed. Run brain install again."
    }
    $actual = Get-FileSha256 -Path $Path
    if ($actual -ne $Sha256.ToLowerInvariant()) {
        Remove-Item -LiteralPath $Path -Force -ErrorAction SilentlyContinue
        throw "The model file does not match its pinned SHA-256, so it was removed and will not be used. Run brain install again; if it happens again, the source may have changed."
    }
    return $actual
}

function Get-ResumeOffset {
    # How many bytes of a partial download to keep: all of them while they are not more than the whole file, else none.
    param([string]$PartPath, [int64]$Size)
    if (-not (Test-Path -LiteralPath $PartPath -PathType Leaf)) { return [int64]0 }
    $have = (Get-Item -LiteralPath $PartPath).Length
    if ($have -gt $Size) { return [int64]0 }
    return [int64]$have
}

function Test-ContentRange {
    # A 206 answer is good only when it starts where we asked and its total is the pinned size.
    param([string]$Header, [int64]$Have, [int64]$Size)
    if ($Header -notmatch '^\s*bytes\s+(\d+)-(\d+)/(\d+)\s*$') { return $false }
    return (([int64]$Matches[1] -eq $Have) -and ([int64]$Matches[3] -eq $Size) -and ([int64]$Matches[2] -lt $Size))
}

function Test-RedirectAllowed {
    # Every hop of the download is https. Plain http is allowed only for a catalogue that itself names this PC's loopback
    # (a test server) and only to that same loopback address.
    param([uri]$From, [uri]$To)
    if ($To.Scheme -eq 'https') { return $true }
    if ($To.Scheme -eq 'http' -and $From.Scheme -eq 'http' -and $To.IsLoopback -and $From.IsLoopback) { return $true }
    return $false
}

function Open-BrainResponse {
    # GET with an optional Range, following redirects by hand (at most 5), https only. Returns the final response; throws on
    # a hop that is not allowed. A 416 is returned as the response so the caller can start again.
    param([string]$Url, [int64]$Have)
    $first = [uri]$Url
    $current = $first
    for ($hop = 0; $hop -le 5; $hop++) {
        $request = [System.Net.HttpWebRequest]::Create($current)
        $request.UserAgent = 'FreeDuet-launcher'
        $request.Timeout = 60000
        $request.ReadWriteTimeout = 60000
        $request.AllowAutoRedirect = $false
        if ($Have -gt 0) { $request.AddRange([int64]$Have) }
        try { $response = $request.GetResponse() } catch [System.Net.WebException] {
            if ($null -eq $_.Exception.Response) { throw }
            $response = $_.Exception.Response
        }
        $code = [int]$response.StatusCode
        if ($code -in 301, 302, 303, 307, 308) {
            $location = $response.Headers['Location']
            $response.Close()
            if (-not $location) { throw 'The download was redirected with no address.' }
            $next = New-Object System.Uri($current, $location)
            if (-not (Test-RedirectAllowed -From $first -To $next)) { throw "The download was redirected to '$($next.Scheme)://$($next.Host)', which is not https, so it was refused." }
            $current = $next
            continue
        }
        return $response
    }
    throw 'The download was redirected too many times.'
}

function Invoke-BrainDownload {
    # Downloads the pinned model to <Destination>.part, resuming a partial file with a Range request, then checks its size
    # and SHA-256 (Assert-BrainFile removes it if either is wrong) and only then moves it to $Destination. Redirects are
    # https only; a 206 must start at the byte asked for and name the pinned total; nothing beyond the pinned size is
    # ever written; a 416 starts again from zero.
    param($Spec, [string]$Destination, [scriptblock]$Report = { param($t) })
    $part = "$Destination.part"
    [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor [System.Net.SecurityProtocolType]::Tls12
    $have = Get-ResumeOffset -PartPath $part -Size $Spec.Size
    if ($have -eq 0 -and (Test-Path -LiteralPath $part)) { Remove-Item -LiteralPath $part -Force }
    if ($have -lt $Spec.Size) {
        $response = Open-BrainResponse -Url $Spec.Url -Have $have
        try {
            $code = [int]$response.StatusCode
            if ($code -eq 416) {
                Remove-Item -LiteralPath $part -Force -ErrorAction SilentlyContinue
                $response.Close()
                $have = 0
                $response = Open-BrainResponse -Url $Spec.Url -Have 0
                $code = [int]$response.StatusCode
            }
            if ($code -ne 200 -and $code -ne 206) { throw "The download was answered with HTTP $code." }
            $mode = [System.IO.FileMode]::Append
            if ($code -eq 206) {
                if (-not (Test-ContentRange -Header $response.Headers['Content-Range'] -Have $have -Size $Spec.Size)) {
                    Remove-Item -LiteralPath $part -Force -ErrorAction SilentlyContinue
                    throw 'The server answered a range that is not the one asked for (or not of the pinned size), so the partial file was removed. Run brain install again.'
                }
            } else {
                # A full answer: start from zero, whatever was there.
                $have = 0; $mode = [System.IO.FileMode]::Create
                if ($response.ContentLength -ge 0 -and [int64]$response.ContentLength -ne [int64]$Spec.Size) {
                    throw "The server says the file is $($response.ContentLength) bytes, not the pinned $($Spec.Size). Nothing was downloaded."
                }
            }
            if ($have -gt 0) { & $Report "resuming at $([math]::Round($have / 1MB)) MB" }
            $out = New-Object System.IO.FileStream($part, $mode, [System.IO.FileAccess]::Write)
            $in = $response.GetResponseStream()
            $tooMuch = $false
            try {
                $buffer = New-Object byte[] (1MB)
                $done = [int64]$have
                $nextReport = $done + [int64]($Spec.Size / 20)
                while (($n = $in.Read($buffer, 0, $buffer.Length)) -gt 0) {
                    if ($done + $n -gt $Spec.Size) { $tooMuch = $true; break }
                    $out.Write($buffer, 0, $n)
                    $done += $n
                    if ($done -ge $nextReport) { & $Report ('{0}% ({1} of {2} MB)' -f [math]::Floor(100 * $done / $Spec.Size), [math]::Round($done / 1MB), [math]::Round($Spec.Size / 1MB)); $nextReport = $done + [int64]($Spec.Size / 20) }
                }
            } finally { $out.Dispose(); if ($null -ne $in) { $in.Dispose() } }
            if ($tooMuch) {
                Remove-Item -LiteralPath $part -Force -ErrorAction SilentlyContinue
                throw "The server sent more than the pinned $($Spec.Size) bytes, so the download was removed."
            }
        } finally { $response.Close() }
    }
    & $Report 'checking the SHA-256'
    $null = Assert-BrainFile -Path $part -Sha256 $Spec.Sha256 -Size $Spec.Size
    Move-Item -LiteralPath $part -Destination $Destination -Force
}

function Get-BrainArgs {
    # llama-server's command line, ALWAYS on 127.0.0.1 (the address is not a parameter: the model never listens on anything
    # else), with no web page. 'fork' (Bonsai, PrismML's fork): the flags openset-llm's own `serve` uses for one stream.
    # 'mainline' (LFM2.5, D312): mainline llama.cpp, the chat template of the model file (--jinja), reasoning off
    # (--reasoning-budget 0) and a 32768-token context, the case that was measured. $ContextSize overrides the context.
    param([string]$ModelPath, [int]$Threads, [int]$Port, [string]$Alias, [string]$Engine = 'fork', [int]$ContextSize = 0)
    if ($Engine -eq 'mainline') {
        $c = 32768; if ($ContextSize -gt 0) { $c = $ContextSize }
        return @('-m', $ModelPath, '-t', "$Threads", '-c', "$c", '-np', '1', '--jinja', '--reasoning-budget', '0',
            '--host', '127.0.0.1', '--port', "$Port", '--no-webui', '--alias', $Alias)
    }
    $c = 4096; if ($ContextSize -gt 0) { $c = $ContextSize }
    return @('-m', $ModelPath, '-t', "$Threads", '-c', "$c", '-ub', '256', '-np', '1', '--cache-ram', '0', '--ctx-checkpoints', '1',
        '--reasoning', 'off', '--host', '127.0.0.1', '--port', "$Port", '--no-webui', '--alias', $Alias)
}

function Test-BrainBinary {
    # With a pin (the SHA-256 of the SHA256SUMS.txt that sits next to llama-server.exe): the sums file must match the pin
    # and every file it lists must match its line. Without a pin: 'unpinned' (the person's own build; said in status).
    # Returns @{ Ok; Pinned; Detail }.
    param([string]$ExePath, [string]$Pin)
    $dir = Split-Path -Parent $ExePath
    if ([string]::IsNullOrWhiteSpace($Pin)) { return @{ Ok = $true; Pinned = $false; Detail = 'not pinned (no llamaServerSha256 in the config)' } }
    $sums = Join-Path $dir 'SHA256SUMS.txt'
    if (-not (Test-Path -LiteralPath $sums -PathType Leaf)) { return @{ Ok = $false; Pinned = $true; Detail = "there is no SHA256SUMS.txt next to $ExePath" } }
    if ((Get-FileSha256 -Path $sums) -ne $Pin.ToLowerInvariant()) { return @{ Ok = $false; Pinned = $true; Detail = 'SHA256SUMS.txt does not match the pinned llamaServerSha256' } }
    $listed = $false
    foreach ($line in [System.IO.File]::ReadAllLines($sums)) {
        if ($line -notmatch '^([0-9a-f]{64})\s+\*?(\S.*)$') { continue }
        $name = $Matches[2].Trim()
        if ($name -match '[\\/]' -or $name -like '*..*') { return @{ Ok = $false; Pinned = $true; Detail = "SHA256SUMS.txt names '$name', which is not a file of that folder" } }
        $file = Join-Path $dir $name
        if (-not (Test-Path -LiteralPath $file -PathType Leaf) -or (Get-FileSha256 -Path $file) -ne $Matches[1]) { return @{ Ok = $false; Pinned = $true; Detail = "$name does not match SHA256SUMS.txt" } }
        if ($name -eq (Split-Path -Leaf $ExePath)) { $listed = $true }
    }
    if (-not $listed) { return @{ Ok = $false; Pinned = $true; Detail = 'SHA256SUMS.txt does not list the program itself' } }
    # Windows loads a DLL from the program's own folder, so a DLL or program that the sums file does not list is refused.
    $names = @([System.IO.File]::ReadAllLines($sums) | ForEach-Object { if ($_ -match '^[0-9a-f]{64}\s+\*?(\S.*)$') { $Matches[1].Trim().ToLowerInvariant() } })
    foreach ($f in @(Get-ChildItem -LiteralPath $dir -File -Force | Where-Object { $_.Extension -in '.dll', '.exe', '.com', '.sys', '.pyd' })) {
        if ($names -notcontains $f.Name.ToLowerInvariant()) { return @{ Ok = $false; Pinned = $true; Detail = "$($f.Name) is in the folder but not in SHA256SUMS.txt" } }
    }
    return @{ Ok = $true; Pinned = $true; Detail = 'every file matches the pinned SHA256SUMS.txt' }
}

function Test-LlamaServerRuns {
    # Runs `llama-server --version` with its input closed (an empty file), a time limit and its output in files, as the
    # claude probe does, in the base environment plus a TEMP of our own. Returns @{ Ok; Detail }. Only that process is ended.
    param([string]$ExePath, [string]$TempDir)
    $stamp = [guid]::NewGuid().ToString('N')
    if (-not (Test-Path -LiteralPath $TempDir)) { New-Item -ItemType Directory -Force -Path $TempDir | Out-Null }
    $inFile = Join-Path $TempDir "brain-probe-$stamp.in"; $outFile = Join-Path $TempDir "brain-probe-$stamp.out"; $errFile = Join-Path $TempDir "brain-probe-$stamp.err"
    try {
        [System.IO.File]::WriteAllBytes($inFile, (New-Object byte[] 0))
        $saved = Enter-ChildEnvironment -Environment @{ TEMP = $TempDir; TMP = $TempDir }
        try {
            $probe = Start-Process -FilePath $ExePath -ArgumentList @('--version') -WorkingDirectory $TempDir -RedirectStandardInput $inFile `
                -RedirectStandardOutput $outFile -RedirectStandardError $errFile -PassThru -WindowStyle Hidden
        } finally { Exit-ChildEnvironment -Saved $saved }
        $null = $probe.Handle
        if (-not $probe.WaitForExit(20000)) { Stop-OurTree -Entry ([pscustomobject](Get-ProcessIdentity -Process $probe)); return @{ Ok = $false; Detail = 'it did not answer --version in 20 s' } }
        $text = ''
        foreach ($f in $outFile, $errFile) { if (Test-Path -LiteralPath $f) { $text += [System.IO.File]::ReadAllText($f) } }
        if ($probe.ExitCode -ne 0) { return @{ Ok = $false; Detail = "it exited with code $($probe.ExitCode): $(($text.Trim() -split "`n" | Select-Object -First 3) -join ' ')" } }
        return @{ Ok = $true; Detail = (($text.Trim() -split "`n" | Select-Object -First 1)) }
    } catch {
        return @{ Ok = $false; Detail = "it could not be run: $($_.Exception.Message)" }
    } finally { Remove-Item -LiteralPath $inFile, $outFile, $errFile -Force -ErrorAction SilentlyContinue }
}

function Read-BrainState { param([string]$Path) return (Read-State -Path $Path) }

function Save-BrainState {
    param([string]$Path, [hashtable]$State)
    $dir = Split-Path -Parent $Path
    if (-not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    Save-State -Path $Path -State $State
}

function Get-FreeLoopbackPort {
    # A port the system hands out on 127.0.0.1 right now.
    $l = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, 0)
    try { $l.Start(); return ([System.Net.IPEndPoint]$l.LocalEndpoint).Port } finally { $l.Stop() }
}

function Invoke-BrainProbe {
    # Before a 6 GB download: can this llama-server.exe LOAD a model on this PC? It loads a tiny pinned model (1.2 MB,
    # SHA-256 checked like the big one), waits for /health, and ends only the process it started. A program that dies at
    # model load (seen on the hosted runner) is found here, not after the download. Returns @{ Ok; Detail }.
    param([string]$ExePath, $Spec, [string]$Directory, [string]$TempDir, [string]$LogDir, [string]$Engine = 'fork')
    try {
        if (-not (Test-Path -LiteralPath $Directory)) { New-Item -ItemType Directory -Force -Path $Directory | Out-Null }
        $model = Join-Path $Directory $Spec.File
        if (Test-Path -LiteralPath $model) {
            try { $null = Assert-BrainFile -Path $model -Sha256 $Spec.Sha256 -Size $Spec.Size } catch { }
        }
        if (-not (Test-Path -LiteralPath $model)) { Invoke-BrainDownload -Spec $Spec -Destination $model }
        $port = Get-FreeLoopbackPort
        $out = Join-Path $LogDir 'brain-probe.out.log'; $err = Join-Path $LogDir 'brain-probe.err.log'
        $process = Start-Child -Exe $ExePath -ArgumentList (Get-BrainArgs -ModelPath $model -Threads 1 -Port $port -Alias $Spec.Alias -Engine $Engine -ContextSize 4096) `
            -WorkingDirectory (Split-Path -Parent $ExePath) -Environment (Get-BrainEnv -TempDir $TempDir) -OutLog $out -ErrLog $err
        $identity = Get-ProcessIdentity -Process $process
        try {
            $deadline = (Get-Date).AddSeconds(40)
            while ((Get-Date) -lt $deadline) {
                if ($process.HasExited) { return @{ Ok = $false; Detail = "it exited with code $($process.ExitCode) while loading the test model (log: $err)" } }
                $h = Get-Http -Url "http://127.0.0.1:$port/health" -TimeoutSeconds 2
                if ($h.Code -eq 200) { return @{ Ok = $true; Detail = 'it loaded the test model and answered /health' } }
                Start-Sleep -Milliseconds 500
            }
            return @{ Ok = $false; Detail = 'it did not answer /health within 40 s with the test model' }
        } finally { Stop-OurTree -Entry ([pscustomobject]$identity) }
    } catch {
        return @{ Ok = $false; Detail = "the test could not be done: $($_.Exception.Message)" }
    }
}

function Get-BrainEnv {
    # llama-server needs nothing of ours: the base names and a TEMP of its own. No secret, no token, no proxy name.
    param([string]$TempDir)
    return @{ TEMP = $TempDir; TMP = $TempDir }
}

function Invoke-AgentPanel {
    # The agent's own route for a provider card, the one the app's page uses: PUT /engines/panel/llamacpp. The agent token
    # and the server's key (D442) come from the settings map and go only in headers; neither is printed. Returns @{ Code; Body }.
    param([int]$AgentPort, [string]$Token, [string]$Key, [string]$Method, [string]$Path, $Body = $null)
    $headers = @{ 'x-openbot-agent-token' = $Token; 'x-freeduet-learning-key' = $Key }
    if ($null -ne $Body) { return (Get-Http -Url "http://127.0.0.1:$AgentPort$Path" -Method $Method -Headers $headers -Body ($Body | ConvertTo-Json -Compress) -TimeoutSeconds 20) }
    return (Get-Http -Url "http://127.0.0.1:$AgentPort$Path" -Method $Method -Headers $headers -TimeoutSeconds 20)
}

function Get-LlamacppCard {
    # The llamacpp card as the agent shows it, or $null when the agent did not answer.
    param([int]$AgentPort, [string]$Token, [string]$Key)
    $state = Invoke-AgentPanel -AgentPort $AgentPort -Token $Token -Key $Key -Method 'GET' -Path '/engines/panel'
    if ($state.Code -ne 200) { return $null }
    try { return @(($state.Body | ConvertFrom-Json).providers | Where-Object { $_.id -eq 'llamacpp' })[0] } catch { return $null }
}

function Connect-BrainCard {
    # Switches the `llamacpp` card on and points it at the brain, ONLY when it is off. A PUT with enabled=true appends the
    # card to the end of the light assistants' chain (engine_panel._set_chains), which would undo a place the person gave
    # it (D115), so a card that is already on is never written again: if it points at our address it is simply connected,
    # if it points elsewhere it is the person's own and is left alone. The members' chains and the order route are never
    # touched (the card has no member entry). Returns a sentence.
    param([int]$AgentPort, [string]$Token, [string]$Key, [int]$BrainPort, [string]$Alias)
    $card = Get-LlamacppCard -AgentPort $AgentPort -Token $Token -Key $Key
    if ($null -eq $card) { return 'NOT connected: agent-freeduet did not answer' }
    $ours = "http://127.0.0.1:$BrainPort/v1"
    if ($card.enabled) {
        if ([string]$card.baseUrl -eq $ours) { return 'connected: the llamacpp card is already on and points at the brain (its place in the chain was not touched)' }
        return 'NOT connected: the llamacpp card is on and points at another address (yours), so it was left alone'
    }
    $reply = Invoke-AgentPanel -AgentPort $AgentPort -Token $Token -Key $Key -Method 'PUT' -Path '/engines/panel/llamacpp' -Body @{ enabled = $true; baseUrl = $ours; model = $Alias }
    if ($reply.Code -eq 200) { return 'connected: the llamacpp card is on and points at the brain (added at the end of the light assistants'' chain)' }
    $why = ''
    try { $why = [string](($reply.Body | ConvertFrom-Json).error) } catch { }
    if ($reply.Code -eq 0) { return 'NOT connected: agent-freeduet did not answer' }
    return "NOT connected: agent-freeduet refused the card (HTTP $($reply.Code) $why)"
}

function Test-BrainListener {
    # Who listens on 127.0.0.1:<port>: 'ours' when the registered child holds it, 'other' when some other process does,
    # 'none' when nothing does (yet). When the system will not say who holds a port, that is 'none', never 'ours'.
    param([int]$Port, [int]$ChildPid)
    $owners = @(Get-PortOwnerPid -Port $Port)
    if ($owners.Count -eq 0) { return 'none' }
    if ($owners -contains $ChildPid -and $owners.Count -eq 1) { return 'ours' }
    return 'other'
}

function Disconnect-BrainCard {
    # Switches the card off only when it still points at OUR brain; a card the person set to another address is theirs.
    # Called whether or not the brain process is still alive.
    param([int]$AgentPort, [string]$Token, [string]$Key, [int]$BrainPort)
    $card = Get-LlamacppCard -AgentPort $AgentPort -Token $Token -Key $Key
    if ($null -eq $card) { return 'the card was not touched (agent-freeduet did not answer)' }
    if (-not $card.enabled) { return 'the llamacpp card was already off' }
    if ([string]$card.baseUrl -ne "http://127.0.0.1:$BrainPort/v1") { return 'the llamacpp card points somewhere else (yours), so it was left alone' }
    $reply = Invoke-AgentPanel -AgentPort $AgentPort -Token $Token -Key $Key -Method 'PUT' -Path '/engines/panel/llamacpp' -Body @{ enabled = $false }
    if ($reply.Code -eq 200) { return 'the llamacpp card is off' }
    return "the llamacpp card could not be switched off (HTTP $($reply.Code))"
}
