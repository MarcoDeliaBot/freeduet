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
#  - A secret is never printed, never put on a command line, and never given to a process that does not need it.
#    Each child gets its own environment, built from an allowlist (Get-ServerEnv, Get-WorkerEnv, Get-AgentEnv),
#    not a copy of the launcher's.
#  - A process is stopped only when it is one the launcher started: its id AND its start time are in the state
#    file, so a reused id is not ours. No process is ever stopped by its name.
#  - The data folder is the person's alone (decision 10 of the design document, section 14.6).

$script:DefaultPorts = @{ Server = 3001; Postgres = 5432; Agent = 4230 }

# The setting names a config file may hold, and the launcher parameter each one stands for.
$script:ConfigKeys = @('dataDir', 'postgresBin', 'pgvectorDir', 'bun', 'python', 'claude', 'appDist', 'serverPort', 'postgresPort', 'agentPort')

# Names every child may have from the launcher's own environment: where Windows keeps itself and the person's
# profile, and the program search path. Nothing here is a credential.
$script:BaseEnvNames = @(
    'PATH', 'PATHEXT', 'SystemRoot', 'windir', 'SystemDrive', 'COMSPEC', 'OS', 'USERNAME', 'USERDOMAIN',
    'COMPUTERNAME', 'USERPROFILE', 'HOMEDRIVE', 'HOMEPATH', 'APPDATA', 'LOCALAPPDATA', 'ProgramData',
    'ProgramFiles', 'ProgramFiles(x86)', 'ProgramW6432', 'CommonProgramFiles', 'CommonProgramFiles(x86)',
    'CommonProgramW6432', 'ALLUSERSPROFILE', 'PROCESSOR_ARCHITECTURE', 'NUMBER_OF_PROCESSORS', 'PSModulePath'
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
# Not here: SUPERVISOR_TOKEN and COMPUTER_TOKEN, because this version starts no computer and no supervisor.
$script:SecretSpec = [ordered]@{
    POSTGRES_PASSWORD       = @(24, 'hex')    # the database's password; start.sh's new_database_password
    KEY_ENCRYPTION_KEY      = @(32, 'base64') # seals saved logins and connections; never replaced once made
    WORKER_SHARED_SECRET    = @(32, 'hex')    # the worker to the server's /internal/routines/run
    MANAGED_AGENT_TOKEN     = @(32, 'base64') # the server to agent-freeduet
    AGENT_TOOL_TOKEN        = @(32, 'base64') # agent-freeduet back to the server's tool route
    FREEDUET_LOCAL_KEY      = @(32, 'hex')    # the server's own model calls to agent-freeduet (/v1/messages)
    FREEDUET_INSTALL_SECRET = @(32, 'hex')    # tells the person's browser from anything else on loopback (D28)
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

function Get-ServerEnv {
    # The API server: the database, the vault key, its tokens, the app it serves, the address of agent-freeduet.
    # No computer is configured (no AGENT_COMPUTER_URL, no supervisor), and FREEDUET_COMPUTERS=none tells the
    # app's setup page so in words. FREEDUET_INTELLIGENCE is always what the settings file says, `off` from setup.
    param($Settings, $Map)
    $server = $Settings.ServerPort
    $agent = $Settings.AgentPort
    $base = "http://127.0.0.1:$($Settings.ServerPort)"
    return @{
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
        WORKER_SHARED_SECRET          = $Map['WORKER_SHARED_SECRET']
        TEMP                          = $Settings.TempDir
        TMP                           = $Settings.TempDir
    }
}

function Get-WorkerEnv {
    param($Settings, $Map)
    return @{
        DATABASE_URL         = (Get-DatabaseUrl -Settings $Settings -Map $Map)
        SERVER_INTERNAL_URL  = "http://127.0.0.1:$($Settings.ServerPort)"
        WORKER_SHARED_SECRET = $Map['WORKER_SHARED_SECRET']
        TEMP                 = $Settings.TempDir
        TMP                  = $Settings.TempDir
    }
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
    $saved = [System.Environment]::GetEnvironmentVariables('Process')
    $process = $null
    try {
        foreach ($name in @($saved.Keys)) {
            if ($script:BaseEnvNames -notcontains $name) { [System.Environment]::SetEnvironmentVariable($name, $null, 'Process') }
        }
        foreach ($name in $Environment.Keys) { [System.Environment]::SetEnvironmentVariable($name, [string]$Environment[$name], 'Process') }
        $quoted = @($ArgumentList | ForEach-Object { Format-Arg -Argument $_ })
        $process = Start-Process -FilePath $Exe -ArgumentList $quoted -WorkingDirectory $WorkingDirectory `
            -RedirectStandardOutput $OutLog -RedirectStandardError $ErrLog -PassThru -WindowStyle Hidden
    } finally {
        foreach ($name in @([System.Environment]::GetEnvironmentVariables('Process').Keys)) {
            [System.Environment]::SetEnvironmentVariable($name, $null, 'Process')
        }
        foreach ($name in @($saved.Keys)) { [System.Environment]::SetEnvironmentVariable($name, [string]$saved[$name], 'Process') }
    }
    return $process
}

function Invoke-Tool {
    # Runs a program to the end with extra environment variables for it alone; returns @{ Code; Output }. Output is
    # text for a person to read; a caller that passes a secret in $Environment never prints Output unfiltered.
    param([string]$Exe, [string[]]$ArgumentList, [hashtable]$Environment = @{}, [string]$WorkingDirectory = '')
    $saved = @{}
    foreach ($name in $Environment.Keys) {
        $saved[$name] = [System.Environment]::GetEnvironmentVariable($name, 'Process')
        [System.Environment]::SetEnvironmentVariable($name, [string]$Environment[$name], 'Process')
    }
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    if ($WorkingDirectory) { Push-Location -LiteralPath $WorkingDirectory }
    try {
        $lines = & $Exe @ArgumentList 2>&1 | ForEach-Object { "$_" }
        $code = $LASTEXITCODE
    } catch {
        $lines = @($_.Exception.Message)
        $code = 127
    } finally {
        if ($WorkingDirectory) { Pop-Location }
        $ErrorActionPreference = $previous
        foreach ($name in $Environment.Keys) { [System.Environment]::SetEnvironmentVariable($name, $saved[$name], 'Process') }
    }
    return @{ Code = $code; Output = (($lines | Out-String).Trim()) }
}

function Initialize-JobType {
    if ('FreeDuetJob' -as [type]) { return }
    Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class FreeDuetJob {
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    static extern IntPtr CreateJobObject(IntPtr attributes, string name);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    static extern IntPtr OpenJobObject(uint access, bool inherit, string name);
    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool AssignProcessToJobObject(IntPtr job, IntPtr process);
    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool TerminateJobObject(IntPtr job, uint exitCode);
    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool CloseHandle(IntPtr handle);
    // Puts a running process in the named job (made on first use). The job outlives this call and this script: it is
    // destroyed when its last process has exited, and a descendant of a process in it is in it too.
    public static bool Assign(string name, IntPtr process) {
        IntPtr job = CreateJobObject(IntPtr.Zero, name);
        if (job == IntPtr.Zero) return false;
        bool ok = AssignProcessToJobObject(job, process);
        CloseHandle(job);
        return ok;
    }
    // Ends every process in the named job. False when there is no such job (nothing of ours is running in it).
    public static bool Terminate(string name) {
        IntPtr job = OpenJobObject(0x0008, false, name);
        if (job == IntPtr.Zero) return false;
        bool ok = TerminateJobObject(job, 1);
        CloseHandle(job);
        return ok;
    }
}
'@
}

function Get-JobName {
    # One job for each data folder, so two stacks on one PC (other data folders, other ports) never end each other.
    param([string]$DataDir)
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try { $hash = $sha.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($DataDir.ToLowerInvariant())) } finally { $sha.Dispose() }
    return ('FreeDuet-' + ((($hash | Select-Object -First 6) | ForEach-Object { $_.ToString('x2') }) -join ''))
}

function Add-ToJob {
    param([string]$JobName, $Process)
    Initialize-JobType
    return [FreeDuetJob]::Assign($JobName, $Process.Handle)
}

function Stop-FreeDuetJob {
    param([string]$JobName)
    Initialize-JobType
    return [FreeDuetJob]::Terminate($JobName)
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

function Stop-OurTree {
    # The fallback when the job could not be used: the process and everything it started, by id, only if it is ours.
    param($Entry)
    if (-not (Test-OurProcess -Entry $Entry)) { return }
    $null = Invoke-Tool -Exe (Join-Path $env:SystemRoot 'System32\taskkill.exe') -ArgumentList @('/T', '/F', '/PID', "$($Entry.pid)")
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
    [System.IO.File]::WriteAllBytes($temp, (New-Object byte[] 0))
    $restricted = Invoke-AclCheck -Bun $Bun -OpenbotRoot $OpenbotRoot -Mode 'restrict' -Path $temp
    if (-not $restricted.Ok) {
        Remove-Item -LiteralPath $temp -Force -ErrorAction SilentlyContinue
        throw "Could not make '$Path' readable by you alone ($($restricted.Output))."
    }
    [System.IO.File]::WriteAllText($temp, $Text, (Get-Utf8NoBom))
    Move-Item -LiteralPath $temp -Destination $Path -Force
}

function Format-Mb {
    param([long]$Bytes)
    return ('{0} MB' -f [math]::Round($Bytes / 1MB))
}
