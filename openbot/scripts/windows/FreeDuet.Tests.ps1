# Pester 5 tests for the Windows launcher's functions (FreeDuet.Lib.ps1; D294, docs/design/windows-native.md, section 15).
#
# STATUS: written on a Linux machine where no PowerShell could be run. They first ran on a GitHub-hosted Windows runner
# (job "launcher end to end" of .github/workflows/windows-native-suite.yml), in Windows PowerShell 5.1 with Pester 5.
#
# The pure parts (config, ports, secrets, settings file, the environment of each child) change nothing. The tests that
# start a process or read an access list are Windows tests: they run real programs (cmd, ping, icacls, bun) in folders
# they make under the runner's own profile, and clean up after themselves.
#
# To run, in Windows PowerShell, from the repository root:
#   Install-Module Pester -MinimumVersion 5.0 -Scope CurrentUser     (once)
#   Invoke-Pester -Path .\openbot\scripts\windows\FreeDuet.Tests.ps1 -Output Detailed

# Pester 5 reads -Skip while it DISCOVERS the file, before any BeforeAll has run, so these two are set here as well.
$script:OnWindows = ($env:OS -eq 'Windows_NT')
$script:BunPath = $null
$discovered = Get-Command bun -ErrorAction SilentlyContinue | Select-Object -First 1
if ($null -ne $discovered) { $script:BunPath = $discovered.Source }

BeforeAll {
    $script:Here = $PSScriptRoot
    . (Join-Path $PSScriptRoot 'FreeDuet.Lib.ps1')
    $script:OnWindows = ($env:OS -eq 'Windows_NT')
    $script:Bun = $null
    $found = Get-Command bun -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($null -ne $found) { $script:Bun = $found.Source }
    $script:OpenbotRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path

    function Get-LauncherScripts {
        $github = Join-Path $PSScriptRoot '..\..\..\.github\windows'
        $files = @('freeduet.ps1', 'FreeDuet.Lib.ps1', 'prepare-python.ps1', 'FreeDuet.Tests.ps1') | ForEach-Object { Join-Path $PSScriptRoot $_ }
        $files += @('fake-claude.ps1', 'launcher-e2e.ps1') | ForEach-Object { Join-Path $github $_ }
        return $files
    }

    function New-TestSettings {
        return [pscustomobject]@{
            OpenbotRoot  = 'C:\fd\openbot'
            DataDir      = 'D:\fd\data'
            TempDir      = 'D:\fd\data\tmp'
            AppDist      = 'C:\fd\openbot\app\dist'
            ServerPort   = 3101
            PostgresPort = 5532
            AgentPort    = 4330
            Claude       = 'C:\tools\claude.exe'
        }
    }
    function New-TestMap {
        $map = [ordered]@{}
        $null = Add-MissingSettings -Map $map
        return $map
    }
}

Describe 'the config file' {
    BeforeEach { $script:File = Join-Path ([System.IO.Path]::GetTempPath()) ("fd-config-" + [guid]::NewGuid().ToString('N') + '.json') }
    AfterEach { Remove-Item -LiteralPath $script:File -Force -ErrorAction SilentlyContinue }

    It 'reads the settings it knows' {
        Set-Content -LiteralPath $script:File -Value '{ "bun": "C:\\b\\bun.exe", "serverPort": 3101 }' -Encoding ascii
        $cfg = Read-ConfigFile -Path $script:File
        $cfg['bun'] | Should -Be 'C:\b\bun.exe'
        $cfg['serverPort'] | Should -Be 3101
    }
    It 'refuses a key that is not a setting, and says which' {
        Set-Content -LiteralPath $script:File -Value '{ "bunn": "x" }' -Encoding ascii
        { Read-ConfigFile -Path $script:File } | Should -Throw "*'bunn'*not a setting*"
    }
    It 'refuses text that is not JSON' {
        Set-Content -LiteralPath $script:File -Value 'bun = x' -Encoding ascii
        { Read-ConfigFile -Path $script:File } | Should -Throw '*not valid JSON*'
    }
    It 'refuses a file that is not there, and treats no file as no settings' {
        { Read-ConfigFile -Path (Join-Path ([System.IO.Path]::GetTempPath()) 'fd-no-such-file.json') } | Should -Throw '*does not exist*'
        (Read-ConfigFile -Path '').Count | Should -Be 0
    }
}

Describe 'which value wins' {
    It 'takes the parameter, then the config file, then the fallback' {
        Resolve-Setting 'param' @{ bun = 'file' } 'bun' 'fallback' | Should -Be 'param'
        Resolve-Setting $null @{ bun = 'file' } 'bun' 'fallback' | Should -Be 'file'
        Resolve-Setting '' @{} 'bun' 'fallback' | Should -Be 'fallback'
    }
    It 'takes a port from the parameter, the config file, what setup stored, then the default' {
        Resolve-Port 3101 @{ serverPort = 3201 } 'serverPort' '3301' 3001 | Should -Be 3101
        Resolve-Port 0 @{ serverPort = 3201 } 'serverPort' '3301' 3001 | Should -Be 3201
        Resolve-Port 0 @{} 'serverPort' '3301' 3001 | Should -Be 3301
        Resolve-Port 0 @{} 'serverPort' $null 3001 | Should -Be 3001
    }
    It 'refuses a number that is not a port this launcher uses' {
        { Resolve-Port 80 @{} 'serverPort' $null 3001 } | Should -Throw '*not a port*'
        { Resolve-Port 0 @{ serverPort = 70000 } 'serverPort' $null 3001 } | Should -Throw '*not a port*'
    }
}

Describe 'the port check' {
    It 'sees a port that somebody holds, and the same port free once they let go' {
        $holder = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, 0)
        $holder.Start()
        $port = ([System.Net.IPEndPoint]$holder.LocalEndpoint).Port
        try { Test-PortFree -Port $port | Should -BeFalse } finally { $holder.Stop() }
        Test-PortFree -Port $port | Should -BeTrue
    }
    It 'refuses with a sentence that names the port, what it is for, the likely cause and the way out' {
        $sentence = Get-PortRefusal -Port 3001 -What 'the FreeDuet server' -Parameter 'ServerPort' -Holder 'com.docker.backend'
        $sentence | Should -BeLike '*Port 3001 (the FreeDuet server) is already in use by ''com.docker.backend''*'
        $sentence | Should -BeLike '*Docker*'
        $sentence | Should -BeLike '*does not stop it*'
        $sentence | Should -BeLike '*-ServerPort*'
    }
    It 'throws that refusal for a busy port and stops nothing' {
        $holder = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, 0)
        $holder.Start()
        $port = ([System.Net.IPEndPoint]$holder.LocalEndpoint).Port
        try {
            { Assert-PortsFree -Wanted @(@{ Port = $port; What = 'the database'; Parameter = 'PostgresPort' }) } | Should -Throw "*Port $port (the database) is already in use*"
            # The holder is still there: nothing was stopped.
            Test-PortFree -Port $port | Should -BeFalse
        } finally { $holder.Stop() }
    }
}

Describe 'secrets' {
    It 'makes hex and base64 of the length asked, and never the same twice' {
        $hex = New-Secret -Bytes 32 -Encoding hex
        $hex | Should -Match '^[0-9a-f]{64}$'
        $b64 = New-Secret -Bytes 32 -Encoding base64
        [Convert]::FromBase64String($b64).Length | Should -Be 32
        (New-Secret -Bytes 32 -Encoding hex) | Should -Not -Be $hex
    }
    It 'makes every secret start.sh makes that this version uses, and FREEDUET_INTELLIGENCE=off' {
        $map = [ordered]@{}
        $made = @(Add-MissingSettings -Map $map)
        foreach ($name in 'POSTGRES_PASSWORD', 'KEY_ENCRYPTION_KEY', 'WORKER_SHARED_SECRET', 'MANAGED_AGENT_TOKEN', 'AGENT_TOOL_TOKEN', 'FREEDUET_LOCAL_KEY', 'FREEDUET_INSTALL_SECRET', 'SUPERVISOR_TOKEN', 'FREEDUET_CONNECTIONS_KEY', 'FREEDUET_LEARNING_KEY') {
            $made | Should -Contain $name
            $map[$name] | Should -Not -BeNullOrEmpty
        }
        $map['FREEDUET_INTELLIGENCE'] | Should -Be 'off'
        # The server's own shape checks: the install secret is [A-Za-z0-9_-]{32,256}, the vault key is 32 bytes of base64.
        $map['FREEDUET_INSTALL_SECRET'] | Should -Match '^[A-Za-z0-9_-]{32,256}$'
        [Convert]::FromBase64String($map['KEY_ENCRYPTION_KEY']).Length | Should -Be 32
        # D310: every member's computer token is made from this, and the supervisor refuses one shorter than 32 characters.
        $map['SUPERVISOR_TOKEN'] | Should -Match '^[0-9a-f]{64}$'
        # D382: the key that seals a plan sign-in; agent-freeduet's store takes exactly 64 lower-case hex characters, as start.sh makes.
        $map['FREEDUET_CONNECTIONS_KEY'] | Should -Match '^[0-9a-f]{64}$'
    }
    It 'keeps what is there: the vault key above all, and an Intelligence setting the person chose' {
        $map = [ordered]@{ KEY_ENCRYPTION_KEY = 'kept-key-value'; FREEDUET_INTELLIGENCE = 'on' }
        $made = @(Add-MissingSettings -Map $map)
        $map['KEY_ENCRYPTION_KEY'] | Should -Be 'kept-key-value'
        $map['FREEDUET_INTELLIGENCE'] | Should -Be 'on'
        $made | Should -Not -Contain 'KEY_ENCRYPTION_KEY'
        $made | Should -Not -Contain 'FREEDUET_INTELLIGENCE'
        @(Add-MissingSettings -Map $map).Count | Should -Be 0
    }
    It 'returns names, not values' {
        $map = [ordered]@{}
        $made = (@(Add-MissingSettings -Map $map)) -join ' '
        foreach ($name in $map.Keys) { if ($map[$name].Length -gt 8) { $made | Should -Not -BeLike "*$($map[$name])*" } }
    }
}

Describe 'the settings file' {
    It 'writes and reads back, with quotes, comments and the last line winning' {
        $text = "# a comment`nA=1`nB=`"two words`"`nC='x'`n`nA=3`n"
        $map = ConvertFrom-EnvText -Text $text
        $map['A'] | Should -Be '3'
        $map['B'] | Should -Be 'two words'
        $map['C'] | Should -Be 'x'
        (ConvertFrom-EnvText -Text (ConvertTo-EnvText -Map $map))['B'] | Should -Be 'two words'
    }
    It 'refuses a value with a line break and a name that is not a name' {
        { ConvertTo-EnvText -Map @{ A = "x`ny" } } | Should -Throw '*line break*'
        { ConvertTo-EnvText -Map @{ 'A B' = 'x' } } | Should -Throw '*not a setting name*'
    }
    It 'writes no byte-order mark' {
        $path = Join-Path ([System.IO.Path]::GetTempPath()) ("fd-env-" + [guid]::NewGuid().ToString('N'))
        try {
            [System.IO.File]::WriteAllText($path, (ConvertTo-EnvText -Map @{ A = '1' }), (Get-Utf8NoBom))
            $bytes = [System.IO.File]::ReadAllBytes($path)
            $bytes[0] | Should -Be ([byte][char]'A')
        } finally { Remove-Item -LiteralPath $path -Force -ErrorAction SilentlyContinue }
    }
}

Describe 'what each child is given' {
    BeforeAll {
        $script:Settings = New-TestSettings
        $script:Map = New-TestMap
    }
    It 'gives the server no computer, says so, and always Intelligence off from setup' {
        $e = Get-ServerEnv -Settings $script:Settings -Map $script:Map
        $e.ContainsKey('AGENT_COMPUTER_URL') | Should -BeFalse
        $e.ContainsKey('COMPUTER_SUPERVISOR_URL') | Should -BeFalse
        $e.ContainsKey('COMPUTER_TOKEN') | Should -BeFalse
        $e.ContainsKey('SUPERVISOR_TOKEN') | Should -BeFalse
        $e['FREEDUET_COMPUTERS'] | Should -Be 'none'
        $e['FREEDUET_INTELLIGENCE'] | Should -Be 'off'
        $e['OPENBOT_SINGLE_USER'] | Should -Be 'true'
    }
    It 'uses 127.0.0.1 and the ports it was given, everywhere' {
        $e = Get-ServerEnv -Settings $script:Settings -Map $script:Map
        $e['PORT'] | Should -Be '3101'
        $e['SERVER_PORT'] | Should -Be '3101'
        $e['MANAGED_AGENT_AG_UI_URL'] | Should -Be 'http://127.0.0.1:4330/'
        $e['AGENT_ENDPOINT_ALLOWED_HOSTS'] | Should -Be '127.0.0.1:4330'
        $e['ANTHROPIC_BASE_URL'] | Should -Be 'http://127.0.0.1:4330'
        $e['DATABASE_URL'] | Should -BeLike 'postgres://openbot:*@127.0.0.1:5532/openbot'
        foreach ($value in $e.Values) { $value | Should -Not -BeLike '*localhost:5432*' }
    }
    It 'gives the worker its three settings and nothing else of ours' {
        $e = Get-WorkerEnv -Settings $script:Settings -Map $script:Map
        (@($e.Keys) | Sort-Object) -join ',' | Should -Be 'DATABASE_URL,SERVER_INTERNAL_URL,TEMP,TMP,WORKER_SHARED_SECRET'
    }
    It 'gives agent-freeduet what the compose file does and no database, no vault key, no API key' {
        $e = Get-AgentEnv -Settings $script:Settings -Map $script:Map
        foreach ($name in 'DATABASE_URL', 'KEY_ENCRYPTION_KEY', 'WORKER_SHARED_SECRET', 'FREEDUET_INSTALL_SECRET', 'POSTGRES_PASSWORD', 'ANTHROPIC_API_KEY', 'ANTHROPIC_BASE_URL', 'CLAUDE_CODE_OAUTH_TOKEN') {
            $e.ContainsKey($name) | Should -BeFalse -Because "$name is not the service's"
        }
        $e['PYTHONUTF8'] | Should -Be '1'
        $e['OPENBOT_TOOL_URL'] | Should -Be 'http://127.0.0.1:3101/api/agent-tools/call'
        $e['CLAUDE_BIN'] | Should -Be 'C:\tools\claude.exe'
    }
    It 'puts the CLI''s config folder inside the data folder, never in the person''s own profile' {
        $e = Get-AgentEnv -Settings $script:Settings -Map $script:Map
        $e['CLAUDE_CONFIG_DIR'] | Should -Be 'D:\fd\data\claude'
        $e['TEMP'] | Should -Be 'D:\fd\data\tmp'
    }
}

Describe 'a child of the launcher' -Skip:(-not $script:OnWindows) {
    It 'gets the base names and the ones it is given, and none of the launcher''s other variables, which come back after' {
        $out = Join-Path ([System.IO.Path]::GetTempPath()) ("fd-env-" + [guid]::NewGuid().ToString('N') + '.out')
        $err = "$out.err"
        $env:FD_TEST_CANARY = 'must-not-pass'
        try {
            $child = Start-Child -Exe (Join-Path $env:SystemRoot 'System32\cmd.exe') -ArgumentList @('/c', 'set') -WorkingDirectory ([System.IO.Path]::GetTempPath()) `
                -Environment @{ FD_TEST_GIVEN = 'passes' } -OutLog $out -ErrLog $err
            $child.WaitForExit(20000) | Should -BeTrue
            $seen = Get-Content -LiteralPath $out -Raw
            $seen | Should -BeLike '*FD_TEST_GIVEN=passes*'
            $seen | Should -Not -BeLike '*FD_TEST_CANARY*'
            $seen | Should -BeLike '*SystemRoot=*'
            $env:FD_TEST_CANARY | Should -Be 'must-not-pass'
        } finally {
            Remove-Item Env:\FD_TEST_CANARY -ErrorAction SilentlyContinue
            Remove-Item -LiteralPath $out, $err -Force -ErrorAction SilentlyContinue
        }
    }
    It 'knows a process by its id and its start time: the same id with another start time is not ours' {
        $log = Join-Path ([System.IO.Path]::GetTempPath()) ("fd-ping-" + [guid]::NewGuid().ToString('N'))
        $child = Start-Child -Exe (Join-Path $env:SystemRoot 'System32\ping.exe') -ArgumentList @('-n', '60', '127.0.0.1') -WorkingDirectory ([System.IO.Path]::GetTempPath()) `
            -Environment @{} -OutLog "$log.out" -ErrLog "$log.err"
        try {
            $identity = Get-ProcessIdentity -Process $child
            Test-OurProcess -Entry ([pscustomobject]$identity) | Should -BeTrue
            Test-OurProcess -Entry ([pscustomobject]@{ pid = $identity.pid; started = ($identity.started + 10000000) }) | Should -BeFalse
            Test-OurProcess -Entry $null | Should -BeFalse
            Stop-OurTree -Entry ([pscustomobject]@{ pid = $identity.pid; started = ($identity.started + 10000000) })
            Test-OurProcess -Entry ([pscustomobject]$identity) | Should -BeTrue   # not ours by that entry, so it was left alone
            Stop-OurTree -Entry ([pscustomobject]$identity)
            Start-Sleep -Milliseconds 500
            Test-OurProcess -Entry ([pscustomobject]$identity) | Should -BeFalse
        } finally {
            if (-not $child.HasExited) { $child.Kill() }
            Remove-Item -LiteralPath "$log.out", "$log.err" -Force -ErrorAction SilentlyContinue
        }
    }
    It 'ends the process and what it started, and only when it is ours' {
        $log = Join-Path ([System.IO.Path]::GetTempPath()) ("fd-tree-" + [guid]::NewGuid().ToString('N'))
        $child = Start-Child -Exe (Join-Path $env:SystemRoot 'System32\cmd.exe') -ArgumentList @('/c', 'ping -n 120 127.0.0.1 > nul') -WorkingDirectory ([System.IO.Path]::GetTempPath()) `
            -Environment @{} -OutLog "$log.out" -ErrLog "$log.err"
        try {
            $grandchildren = @()
            for ($i = 0; $i -lt 30 -and $grandchildren.Count -eq 0; $i++) {
                Start-Sleep -Milliseconds 250
                $grandchildren = @(Get-DescendantIds -RootId $child.Id)
            }
            $grandchildren.Count | Should -BeGreaterThan 0
            $identity = [pscustomobject](Get-ProcessIdentity -Process $child)
            Stop-OurTree -Entry ([pscustomobject]@{ pid = $identity.pid; started = ($identity.started + 10000000) })
            $child.HasExited | Should -BeFalse   # not ours by that record, so it was left alone
            Stop-OurTree -Entry $identity
            Start-Sleep -Milliseconds 800
            $child.HasExited | Should -BeTrue
            foreach ($id in $grandchildren) { Get-Process -Id $id -ErrorAction SilentlyContinue | Should -BeNullOrEmpty }
        } finally {
            if (-not $child.HasExited) { $child.Kill() }
            Remove-Item -LiteralPath "$log.out", "$log.err" -Force -ErrorAction SilentlyContinue
        }
    }
    It 'asks a loopback server with no proxy and says 0 when nobody answers' {
        $port = 0
        $probe = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, 0)
        $probe.Start(); $port = ([System.Net.IPEndPoint]$probe.LocalEndpoint).Port; $probe.Stop()
        (Get-Http -Url "http://127.0.0.1:$port/health" -TimeoutSeconds 2).Code | Should -Be 0
    }
}

Describe 'which processes count as ours when a program is stopped' {
    BeforeEach {
        $script:RootTime = [datetime]::SpecifyKind([datetime]'2026-12-28T10:00:00', [System.DateTimeKind]::Local)
        $script:RootStamp = $script:RootTime.ToFileTimeUtc()
        $script:Table = @()
        Mock Get-CimInstance { return $script:Table }
        function New-Row {
            param([int]$Id, [int]$Parent, [double]$Seconds)
            return [pscustomobject]@{ ProcessId = $Id; ParentProcessId = $Parent; CreationDate = $script:RootTime.AddSeconds($Seconds) }
        }
    }
    It 'follows the children and their children while the root runs' {
        $script:Table = @((New-Row 500 4 0), (New-Row 600 500 1), (New-Row 601 600 2), (New-Row 900 4 3))
        @(Get-DescendantIds -RootId 500 -RootStarted $script:RootStamp | Sort-Object) | Should -Be @(600, 601)
    }
    It 'leaves alone an older program whose own dead parent once had the id of a root that is gone' {
        $script:Table = @((New-Row 700 500 -7200), (New-Row 701 700 -3600))
        @(Get-DescendantIds -RootId 500 -RootStarted $script:RootStamp).Count | Should -Be 0
        @(Get-DescendantIds -RootId 500).Count | Should -Be 0
        @(Get-DescendantRecords -RootId 500 -RootStarted $script:RootStamp).Count | Should -Be 0
    }
    It 'still finds a child of ours that outlived the root' {
        $script:Table = @((New-Row 700 500 -7200), (New-Row 600 500 1))
        @(Get-DescendantIds -RootId 500 -RootStarted $script:RootStamp) | Should -Be @(600)
    }
    It 'follows nothing when the id of the root now belongs to another program' {
        $script:Table = @((New-Row 500 4 60), (New-Row 800 500 61))
        @(Get-DescendantIds -RootId 500 -RootStarted $script:RootStamp).Count | Should -Be 0
    }
    It 'ends no older program when the root exits between two reads of the process table' {
        $script:Reads = 0
        Mock Get-CimInstance {
            $script:Reads++
            if ($script:Reads -eq 1) { return @((New-Row 500 4 0), (New-Row 600 500 1), (New-Row 700 500 -7200)) }
            return @((New-Row 700 500 -7200), (New-Row 701 700 -3600))
        }
        $script:Ended = @()
        Mock Test-OurProcess { return $true }
        Mock Start-Sleep { }
        Mock Stop-Verified { $script:Ended += $ProcessId; return $true }
        Stop-OurTree -Entry ([pscustomobject]@{ pid = 500; started = $script:RootStamp })
        $script:Reads | Should -Be 2
        $script:Ended | Should -Be @(600, 500)
    }
}

Describe 'the access list of the data folder (decision 10)' -Skip:(-not ($script:OnWindows -and $script:BunPath)) {
    BeforeEach {
        $script:Folder = Join-Path $env:LOCALAPPDATA ('FreeDuet-test-' + [guid]::NewGuid().ToString('N').Substring(0, 12))
        New-Item -ItemType Directory -Path $script:Folder | Out-Null
    }
    AfterEach { Remove-Item -LiteralPath $script:Folder -Recurse -Force -ErrorAction SilentlyContinue }

    It 'holds for a new folder under the profile and for a file made inside it, by the rule the backup uses' {
        $folder = Invoke-AclCheck -Bun $script:Bun -OpenbotRoot $script:OpenbotRoot -Mode 'folder' -Path $script:Folder
        Write-Host "folder: $($folder.Output)"
        $folder.Ok | Should -BeTrue
        $file = Join-Path $script:Folder 'inside.txt'
        Set-Content -LiteralPath $file -Value 'x' -Encoding ascii
        $inside = Invoke-AclCheck -Bun $script:Bun -OpenbotRoot $script:OpenbotRoot -Mode 'file' -Path $file
        Write-Host "file:   $($inside.Output)"
        $inside.Ok | Should -BeTrue
    }
    It 'refuses a folder that somebody else can read, with a sentence that names the folder' {
        $granted = Invoke-Tool -Exe (Join-Path $env:SystemRoot 'System32\icacls.exe') -ArgumentList @($script:Folder, '/grant', '*S-1-5-32-545:(OI)(CI)R')
        $granted.Code | Should -Be 0
        $folder = Invoke-AclCheck -Bun $script:Bun -OpenbotRoot $script:OpenbotRoot -Mode 'folder' -Path $script:Folder
        $folder.Ok | Should -BeFalse
        (Get-AclRefusal -Path $script:Folder -Output $folder.Output) | Should -BeLike "*$($script:Folder)*can be read by somebody besides you*"
    }
    It 'makes a secret file owner-only before the secrets are in it, and judges it by the strict rule' {
        $path = Join-Path $script:Folder 'freeduet.env'
        Write-SecretFile -Path $path -Text "A=1`n" -Bun $script:Bun -OpenbotRoot $script:OpenbotRoot
        (Get-Content -LiteralPath $path -Raw) | Should -Be "A=1`n"
        $strict = Invoke-AclCheck -Bun $script:Bun -OpenbotRoot $script:OpenbotRoot -Mode 'strict' -Path $path
        Write-Host "env file: $($strict.Output)"
        $strict.Ok | Should -BeTrue
        Test-Path -LiteralPath "$path.new" | Should -BeFalse
    }
}

Describe 'review fixes of 3 December 2026' {
    It 'hides the password of a database address in a line a tool printed' {
        $pw = 'p' + 'w' + [guid]::NewGuid().ToString('N')
        $shown = Hide-Secrets -Text "failed: postgres://openbot:$pw@127.0.0.1:5532/openbot and postgresql://u:$pw@h/db"
        $shown | Should -Not -BeLike "*$pw*"
        $shown | Should -BeLike '*postgres://openbot:***@127.0.0.1:5532/openbot*'
        $shown | Should -BeLike '*postgresql://u:***@h/db*'
        Hide-Secrets -Text 'nothing to hide here' | Should -Be 'nothing to hide here'
    }
    It 'reads postmaster.pid and says it is ours only for this data folder and this port' {
        $dir = Join-Path ([System.IO.Path]::GetTempPath()) ('fd-pm-' + [guid]::NewGuid().ToString('N'))
        New-Item -ItemType Directory -Path $dir | Out-Null
        try {
            $file = Join-Path $dir 'postmaster.pid'
            Read-PostmasterPid -Path $file | Should -BeNullOrEmpty
            Set-Content -LiteralPath $file -Value @('1234', 'D:\fd\data\postgres', '1700000000', '5532', 'x')
            $info = Read-PostmasterPid -Path $file
            $info.Pid | Should -Be 1234
            Test-PostmasterNames -Info $info -PgData 'D:\fd\data\postgres' -Port 5532 | Should -BeTrue
            Test-PostmasterNames -Info $info -PgData 'd:\FD\data\postgres\' -Port 5532 | Should -BeTrue
            Test-PostmasterNames -Info @{ Pid = 1; Port = 5532; DataDir = 'D:/fd/data/postgres' } -PgData 'D:\fd\data\postgres' -Port 5532 | Should -BeTrue -Because 'Postgres writes forward slashes on Windows'
            Test-PostmasterNames -Info $info -PgData 'D:\fd\data\postgres' -Port 5533 | Should -BeFalse
            Test-PostmasterNames -Info $info -PgData 'D:\other\postgres' -Port 5532 | Should -BeFalse
            Test-PostmasterNames -Info $null -PgData 'D:\fd\data\postgres' -Port 5532 | Should -BeFalse
            Set-Content -LiteralPath $file -Value 'garbage'
            Read-PostmasterPid -Path $file | Should -BeNullOrEmpty
        } finally {
            Remove-Item -LiteralPath $dir -Recurse -Force -ErrorAction SilentlyContinue
        }
    }
    It 'does not call a Postgres ours when its data folder has no postmaster.pid' {
        $dir = Join-Path ([System.IO.Path]::GetTempPath()) ('fd-pm2-' + [guid]::NewGuid().ToString('N'))
        New-Item -ItemType Directory -Path $dir | Out-Null
        try { Test-PostgresOurs -PgData $dir -Port 5532 | Should -BeFalse }
        finally { Remove-Item -LiteralPath $dir -Recurse -Force -ErrorAction SilentlyContinue }
    }
    It 'leaves no .new file behind when the secret file cannot be written' {
        Mock Invoke-AclCheck { return @{ Ok = $false; Output = 'refused for the test' } }
        $dir = Join-Path ([System.IO.Path]::GetTempPath()) ('fd-sf-' + [guid]::NewGuid().ToString('N'))
        New-Item -ItemType Directory -Path $dir | Out-Null
        try {
            $path = Join-Path $dir 'freeduet.env'
            { Write-SecretFile -Path $path -Text 'A=1' -Bun 'bun' -OpenbotRoot $dir } | Should -Throw
            Test-Path -LiteralPath "$path.new" | Should -BeFalse
            Test-Path -LiteralPath $path | Should -BeFalse
        } finally {
            Remove-Item -LiteralPath $dir -Recurse -Force -ErrorAction SilentlyContinue
        }
    }
    It 'parses every script of the launcher, with no backtick outside a string except as a line continuation' {
        # A backtick followed by a backslash once sat where a continuation was meant: it parses, and Start-Process then threw.
        foreach ($file in (Get-LauncherScripts)) {
            $tokens = $null; $errors = $null
            $null = [System.Management.Automation.Language.Parser]::ParseFile($file, [ref]$tokens, [ref]$errors)
            if (@($errors).Count -gt 0) { throw "$file does not parse: $($errors[0].Message) (line $($errors[0].Extent.StartLineNumber))" }
            foreach ($token in $tokens) {
                $kind = "$($token.Kind)"
                if (@('Generic', 'Identifier', 'Parameter', 'Number', 'Variable') -contains $kind -and $token.Text.Contains([string][char]96)) {
                    throw "$file line $($token.Extent.StartLineNumber): a backtick that is not a line continuation, in '$($token.Text)'"
                }
            }
        }
    }
    It 'passes no double quote inside an argument of a call made with & or to a known native program (it checks those calls only)' {
        # Windows PowerShell 5.1 drops such a quote; PowerShell 7 keeps it. Found on a real PC with 5.1 only.
        $native = @('icacls', 'bun', 'python', 'pip', 'node', 'git', 'pg_ctl', 'psql', 'initdb', 'createdb', 'pg_isready')
        foreach ($file in (Get-LauncherScripts)) {
            $tokens = $null; $errors = $null
            $ast = [System.Management.Automation.Language.Parser]::ParseFile($file, [ref]$tokens, [ref]$errors)
            $commands = $ast.FindAll({ param($node) $node -is [System.Management.Automation.Language.CommandAst] }, $true)
            foreach ($command in $commands) {
                $name = "$($command.GetCommandName())".ToLowerInvariant()
                $isNative = ("$($command.InvocationOperator)" -eq 'Ampersand') -or $name.EndsWith('.exe') -or ($native -contains $name)
                if (-not $isNative) { continue }
                foreach ($element in @($command.CommandElements | Select-Object -Skip 1)) {
                    $strings = $element.FindAll({ param($node) $node -is [System.Management.Automation.Language.StringConstantExpressionAst] -or $node -is [System.Management.Automation.Language.ExpandableStringExpressionAst] }, $true)
                    foreach ($string in $strings) {
                        if ($string.Value.Contains('"')) { throw "$file line $($string.Extent.StartLineNumber): a double quote inside a native argument" }
                    }
                }
            }
        }
    }
    It 'gives the programs that reach the internet the proxy and certificate names, one spelling each, and keeps our own parts off the proxy' {
        $settings = New-TestSettings
        $map = New-TestMap
        $names = 'HTTPS_PROXY', 'HTTP_PROXY', 'NO_PROXY', 'SSL_CERT_FILE'
        $before = @{}
        foreach ($n in $names) { $before[$n] = [System.Environment]::GetEnvironmentVariable($n, 'Process') }
        try {
            $env:HTTPS_PROXY = 'http://proxy.test:8080'
            Remove-Item Env:\HTTP_PROXY -ErrorAction SilentlyContinue
            $env:NO_PROXY = 'corp.test, localhost'
            $env:SSL_CERT_FILE = 'D:\fd\ca.pem'
            foreach ($e in (Get-AgentEnv -Settings $settings -Map $map), (Get-ServerEnv -Settings $settings -Map $map), (Get-WorkerEnv -Settings $settings -Map $map)) {
                $e['HTTPS_PROXY'] | Should -Be 'http://proxy.test:8080'
                $e['SSL_CERT_FILE'] | Should -Be 'D:\fd\ca.pem'
                $e['NO_PROXY'] | Should -Be 'corp.test,localhost,127.0.0.1,::1'
            }
            Remove-Item Env:\HTTPS_PROXY, Env:\NO_PROXY
            $none = Get-WorkerEnv -Settings $settings -Map $map
            $none.ContainsKey('NO_PROXY') | Should -BeFalse -Because 'with no proxy set nothing is added'
        } finally {
            foreach ($n in $before.Keys) { [System.Environment]::SetEnvironmentVariable($n, $before[$n], 'Process') }
        }
    }
    It 'never passes the shell''s ANTHROPIC key on: the server has the local key, the other programs have no ANTHROPIC name' {
        $settings = New-TestSettings
        $map = New-TestMap
        $saved = [System.Environment]::GetEnvironmentVariable('ANTHROPIC_API_KEY', 'Process')
        try {
            $shellKey = 'x' + 'y' + 'z' + [guid]::NewGuid().ToString('N')
            $env:ANTHROPIC_API_KEY = $shellKey
            (Get-ServerEnv -Settings $settings -Map $map)['ANTHROPIC_API_KEY'] | Should -Be $map['FREEDUET_LOCAL_KEY']
            $login = Add-ProxyEnv -Environment @{ CLAUDE_CONFIG_DIR = 'D:\fd\data\claude' }   # what login and the status probe are given
            foreach ($e in (Get-WorkerEnv -Settings $settings -Map $map), (Get-AgentEnv -Settings $settings -Map $map), $login) {
                (@($e.Keys) | Where-Object { $_ -like 'ANTHROPIC_*' }).Count | Should -Be 0
                (@($e.Values) | Where-Object { "$_" -eq $shellKey }).Count | Should -Be 0
            }
            (@((Get-ServerEnv -Settings $settings -Map $map).Values) | Where-Object { "$_" -eq $shellKey }).Count | Should -Be 0
        } finally { [System.Environment]::SetEnvironmentVariable('ANTHROPIC_API_KEY', $saved, 'Process') }
    }
    It 'puts the environment back when a tool cannot even be started' {
        $env:FD_TEST_CANARY = 'must-come-back'
        try {
            $r = Invoke-Tool -Exe 'definitely-not-a-program' -ArgumentList @('x') -WorkingDirectory 'D:\fd\no-such-folder'
            $r.Code | Should -Not -Be 0
            $env:FD_TEST_CANARY | Should -Be 'must-come-back'
        } finally { Remove-Item Env:\FD_TEST_CANARY -ErrorAction SilentlyContinue }
    }
}

Describe 'a tool of the launcher' -Skip:(-not $script:OnWindows) {
    It 'tells which process holds a port, by its id' {
        $listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, 0)
        $listener.Start()
        try {
            $port = ([System.Net.IPEndPoint]$listener.LocalEndpoint).Port
            Get-PortOwnerPid -Port $port | Should -Be $PID
        } finally { $listener.Stop() }
    }
    It 'runs with the base names and the ones it is given, not the launcher''s other variables' {
        $env:FD_TEST_CANARY = 'must-not-pass'
        try {
            $r = Invoke-Tool -Exe (Join-Path $env:SystemRoot 'System32\cmd.exe') -ArgumentList @('/c', 'set') -Environment @{ FD_TEST_GIVEN = 'passes' }
            $r.Output | Should -BeLike '*FD_TEST_GIVEN=passes*'
            $r.Output | Should -Not -BeLike '*FD_TEST_CANARY*'
            $env:FD_TEST_CANARY | Should -Be 'must-not-pass'
        } finally { Remove-Item Env:\FD_TEST_CANARY -ErrorAction SilentlyContinue }
    }
    It 'does not end a process whose start time is not the recorded one' {
        $log = Join-Path ([System.IO.Path]::GetTempPath()) ('fd-sv-' + [guid]::NewGuid().ToString('N'))
        $child = Start-Child -Exe (Join-Path $env:SystemRoot 'System32\ping.exe') -ArgumentList @('-n', '30', '127.0.0.1') -WorkingDirectory ([System.IO.Path]::GetTempPath()) `
            -Environment @{} -OutLog "$log.out" -ErrLog "$log.err"
        try {
            $identity = Get-ProcessIdentity -Process $child
            Stop-Verified -ProcessId $identity.pid -Started ($identity.started + 10000000) | Should -BeFalse
            $child.HasExited | Should -BeFalse
            Stop-Verified -ProcessId $identity.pid -Started $identity.started | Should -BeTrue
        } finally {
            if (-not $child.HasExited) { $child.Kill() }
            Remove-Item -LiteralPath "$log.out", "$log.err" -Force -ErrorAction SilentlyContinue
        }
    }
}

Describe 'the person''s language and the folder claude.exe starts in (3 December 2026)' {
    It 'keeps this list of languages the same as the server''s DICTATION_LANGUAGES' {
        $ts = [System.IO.File]::ReadAllText((Join-Path $script:OpenbotRoot 'server\src\dictation\languages.ts'))
        $m = [regex]::Match($ts, '(?s)new Set\(\s*\(\s*(.*?)\)\.split')
        $m.Success | Should -BeTrue
        $codes = ([regex]::Matches($m.Groups[1].Value, '"([^"]*)"') | ForEach-Object { $_.Groups[1].Value }) -join ''
        $server = @($codes.Trim().Split(' ') | Where-Object { $_ -ne '' } | Sort-Object)
        $ours = @($script:PersonLanguages | Sort-Object)
        ($ours -join ' ') | Should -Be ($server -join ' ')
    }
    It 'accepts a code the server accepts, in any case, and nothing else' {
        Resolve-PersonLanguage -Code 'IT' | Should -Be 'it'
        Resolve-PersonLanguage -Code 'nb' | Should -Be 'no'
        Resolve-PersonLanguage -Code 'it-IT' | Should -BeNullOrEmpty
        Resolve-PersonLanguage -Code 'italian' | Should -BeNullOrEmpty
        Resolve-PersonLanguage -Code '' | Should -BeNullOrEmpty
    }
    It 'detects the Windows language at the first setup, and leaves the line out for a language the server does not have' {
        $map = [ordered]@{}
        Set-PersonLanguage -Map $map -Explicit '' -Detected 'it' | Should -Be 'detected'
        $map['FREEDUET_PERSON_LANGUAGE'] | Should -Be 'it'
        $none = [ordered]@{}
        Set-PersonLanguage -Map $none -Explicit '' -Detected 'xx' | Should -Be 'none'
        $none.Contains('FREEDUET_PERSON_LANGUAGE') | Should -BeFalse
    }
    It 'does not change an existing value on a later setup unless -Language is given' {
        $map = [ordered]@{ FREEDUET_PERSON_LANGUAGE = 'de' }
        Set-PersonLanguage -Map $map -Explicit '' -Detected 'it' | Should -Be 'kept'
        $map['FREEDUET_PERSON_LANGUAGE'] | Should -Be 'de'
        Set-PersonLanguage -Map $map -Explicit 'fr' -Detected 'it' | Should -Be 'set'
        $map['FREEDUET_PERSON_LANGUAGE'] | Should -Be 'fr'
    }
    It 'refuses a -Language the server would refuse, and writes nothing' {
        $map = [ordered]@{}
        { Set-PersonLanguage -Map $map -Explicit 'italiano' -Detected 'it' } | Should -Throw '*not a language code*'
        $map.Contains('FREEDUET_PERSON_LANGUAGE') | Should -BeFalse
    }
    It 'gives the language to the server only, and never a value the server would refuse' {
        $settings = New-TestSettings
        $map = New-TestMap
        (Get-ServerEnv -Settings $settings -Map $map).ContainsKey('FREEDUET_PERSON_LANGUAGE') | Should -BeFalse
        $map['FREEDUET_PERSON_LANGUAGE'] = 'it'
        (Get-ServerEnv -Settings $settings -Map $map)['FREEDUET_PERSON_LANGUAGE'] | Should -Be 'it'
        (Get-AgentEnv -Settings $settings -Map $map).ContainsKey('FREEDUET_PERSON_LANGUAGE') | Should -BeFalse
        $map['FREEDUET_PERSON_LANGUAGE'] = 'it-IT'
        (Get-ServerEnv -Settings $settings -Map $map).ContainsKey('FREEDUET_PERSON_LANGUAGE') | Should -BeFalse
    }
    It 'starts claude.exe for login and the status probe in an empty folder that is not the data folder' {
        $data = Join-Path ([System.IO.Path]::GetTempPath()) ('fd-login-' + [guid]::NewGuid().ToString('N'))
        New-Item -ItemType Directory -Path $data | Out-Null
        try {
            Set-Content -LiteralPath (Join-Path $data 'freeduet.env') -Value 'SECRET=x'
            $dir = Get-ClaudeWorkDir -DataDir $data
            $dir | Should -Not -Be $data
            (Split-Path -Parent $dir) | Should -Be $data
            @(Get-ChildItem -LiteralPath $dir -Force).Count | Should -Be 0
        } finally { Remove-Item -LiteralPath $data -Recurse -Force -ErrorAction SilentlyContinue }
        $text = [System.IO.File]::ReadAllText((Join-Path $script:Here 'freeduet.ps1'))
        foreach ($name in 'Invoke-Login', 'Get-ClaudeLine') {
            $body = [regex]::Match($text, "(?s)function $name \{.*?\n\}\n").Value
            $body | Should -Not -BeNullOrEmpty
            $body | Should -BeLike '*Get-ClaudeWorkDir*'
            $body | Should -Not -Match 'WorkingDirectory\s*=?\s*\$(ctx|Context)\.DataDir'
        }
    }
}

Describe 'the local brain (D298)' {
    BeforeAll {
        function New-BrainTemp { $d = Join-Path ([System.IO.Path]::GetTempPath()) ('fd-brain-' + [guid]::NewGuid().ToString('N')); New-Item -ItemType Directory -Path $d | Out-Null; return $d }
        function Write-Bytes { param([string]$Path, [int]$Count) $b = New-Object byte[] $Count; (New-Object System.Random 7).NextBytes($b); [System.IO.File]::WriteAllBytes($Path, $b) }
    }
    Context 'the rule for RAM' {
        It 'offers the brain from 16 GB (decimal) and not below' {
            Test-BrainRam -Bytes ([int64]16000000000) | Should -BeTrue
            Test-BrainRam -Bytes ([int64]15999999999) | Should -BeFalse
            Test-BrainRam -Bytes ([int64]16857000000) | Should -BeTrue -Because 'a 16 GB PC with shared graphics reports about 15.7 GiB'
            Test-BrainRam -Bytes ([int64]12800000000) | Should -BeFalse -Because 'a 12 GB PC'
            Test-BrainRam -Bytes ([int64]8500000000) | Should -BeFalse
        }
        It 'reads the memory and the cores from CIM on Windows' -Skip:(-not $script:OnWindows) {
            (Get-PhysicalRamBytes) | Should -BeGreaterThan 1000000000
            (Get-PhysicalCoreCount) | Should -BeGreaterOrEqual 1
        }
        It 'uses the physical cores, the person''s number when given, and half the logical ones when the cores are unknown' {
            Resolve-BrainThreads -Override 0 -Cores 16 -Logical 32 | Should -Be 16
            Resolve-BrainThreads -Override 6 -Cores 16 -Logical 32 | Should -Be 6
            Resolve-BrainThreads -Override 0 -Cores $null -Logical 8 | Should -Be 4
            Resolve-BrainThreads -Override 0 -Cores $null -Logical 1 | Should -Be 1
        }
    }
    Context 'the commands' {
        It 'parses brain actions, no action is status, anything else is refused with the list' {
            Resolve-BrainAction -Action '' | Should -Be 'status'
            Resolve-BrainAction -Action 'Install' | Should -Be 'install'
            foreach ($a in 'status', 'install', 'verify', 'on', 'off') { Resolve-BrainAction -Action $a | Should -Be $a }
            { Resolve-BrainAction -Action 'explode' } | Should -Throw '*not a brain command*'
        }
        It 'is a command of the launcher with its parameters' {
            $tokens = $null; $errors = $null
            $ast = [System.Management.Automation.Language.Parser]::ParseFile((Join-Path $script:Here 'freeduet.ps1'), [ref]$tokens, [ref]$errors)
            $errors.Count | Should -Be 0
            $names = @($ast.ParamBlock.Parameters | ForEach-Object { $_.Name.VariablePath.UserPath })
            foreach ($n in 'Action', 'Force', 'LlamaServer', 'LlamaServerMainline', 'BrainModel', 'BrainPort', 'BrainThreads', 'BrainCatalog') { $names | Should -Contain $n }
            ($ast.ParamBlock.Parameters | Where-Object { $_.Name.VariablePath.UserPath -eq 'Command' }).Attributes.PositionalArguments.Value | Should -Contain 'brain'
        }
        It 'has no parameter for the address the brain listens on' {
            $text = [System.IO.File]::ReadAllText((Join-Path $script:Here 'freeduet.ps1'))
            $text | Should -Not -Match '\[(string|int)\]\$(BrainHost|BrainAddress|ListenHost)'
        }
    }
    Context 'the port' {
        It 'refuses FreeDuet''s own ports, the ones agent-freeduet refuses for a card, and a port out of range' {
            foreach ($p in 3001, 3010, 3101, 4230, 4231, 5432, 4300, 4500) { Test-BrainPortAllowed -Port $p | Should -Not -BeNullOrEmpty }
            Test-BrainPortAllowed -Port 80 | Should -BeLike '*not a port*'
            Test-BrainPortAllowed -Port 8190 -Own @(8190) | Should -BeLike '*FreeDuet''s own*'
            Test-BrainPortAllowed -Port 8190 -Own @(3101, 5532, 4330) | Should -BeNullOrEmpty
        }
        It 'has a default that none of those uses, and that the agent''s card check accepts' {
            $script:BrainDefaultPort | Should -Be 8190
            Test-BrainPortAllowed -Port $script:BrainDefaultPort | Should -BeNullOrEmpty
            $py = [System.IO.File]::ReadAllText((Join-Path $script:OpenbotRoot 'agent-freeduet\freeduet\engine_panel.py'))
            $m = [regex]::Match($py, '_REFUSED_LOCAL_PORTS = frozenset\(\{([^}]*)\}\)')
            $m.Success | Should -BeTrue
            $theirs = @($m.Groups[1].Value.Split(',') | ForEach-Object { [int]$_.Trim() } | Sort-Object)
            ($script:BrainRefusedPorts | Sort-Object) -join ' ' | Should -Be ($theirs -join ' ')
        }
        It 'resolves the brain port like the others: parameter, config, stored, default' {
            Resolve-Port 9001 @{} 'brainPort' $null 8190 | Should -Be 9001
            Resolve-Port 0 @{ brainPort = 9002 } 'brainPort' '9003' 8190 | Should -Be 9002
            Resolve-Port 0 @{} 'brainPort' '9003' 8190 | Should -Be 9003
            Resolve-Port 0 @{} 'brainPort' $null 8190 | Should -Be 8190
        }
    }
    Context 'the pinned model and its hash' {
        It 'reads the shipped catalogue, which pins an https address, a SHA-256 and a size' {
            $c = Get-BrainCatalog -Path (Join-Path $script:Here 'brain-model.json')
            $c.Sha256 | Should -Match '^[0-9a-f]{64}$'
            $c.Url | Should -Match '^https://huggingface\.co/prism-ml/Ternary-Bonsai-2-27B-gguf/resolve/[0-9a-f]{40}/'
            $c.Size | Should -BeGreaterThan 5000000000
        }
        It 'refuses a catalogue with a bad hash, an address that is not https, or a file name with a path' {
            $d = New-BrainTemp
            try {
                $good = @{ name = 'n'; alias = 'a'; file = 'm.gguf'; url = 'https://example.org/m.gguf'; sha256 = ('a' * 64); size = 10 }
                $with = { param($k, $v) $h = $good.Clone(); $h[$k] = $v; $h }
                $write = { param($o) $f = Join-Path $d ([guid]::NewGuid().ToString('N') + '.json'); [System.IO.File]::WriteAllText($f, ($o | ConvertTo-Json)); $f }
                { Get-BrainCatalog -Path (& $write $good) } | Should -Not -Throw
                { Get-BrainCatalog -Path (& $write (& $with 'sha256' 'XYZ')) } | Should -Throw '*sha256*'
                { Get-BrainCatalog -Path (& $write (& $with 'url' 'http://example.org/m.gguf')) } | Should -Throw '*https*'
                { Get-BrainCatalog -Path (& $write (& $with 'url' 'http://127.0.0.1:1234/m.gguf')) } | Should -Not -Throw
                { Get-BrainCatalog -Path (& $write (& $with 'file' '..\evil.gguf')) } | Should -Throw '*file name*'
            } finally { Remove-Item -LiteralPath $d -Recurse -Force -ErrorAction SilentlyContinue }
        }
        It 'accepts a file with the pinned size and hash and keeps it' {
            $d = New-BrainTemp
            try {
                $f = Join-Path $d 'm.gguf'; Write-Bytes $f 5000
                $hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $f).Hash.ToLower()
                Assert-BrainFile -Path $f -Sha256 $hash -Size 5000 | Should -Be $hash
                Test-Path -LiteralPath $f | Should -BeTrue
            } finally { Remove-Item -LiteralPath $d -Recurse -Force -ErrorAction SilentlyContinue }
        }
        It 'refuses a corrupted file and REMOVES it' {
            $d = New-BrainTemp
            try {
                $f = Join-Path $d 'm.gguf'; Write-Bytes $f 5000
                $hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $f).Hash.ToLower()
                $bytes = [System.IO.File]::ReadAllBytes($f); $bytes[100] = $bytes[100] -bxor 255; [System.IO.File]::WriteAllBytes($f, $bytes)
                { Assert-BrainFile -Path $f -Sha256 $hash -Size 5000 } | Should -Throw '*does not match its pinned SHA-256*'
                Test-Path -LiteralPath $f | Should -BeFalse
            } finally { Remove-Item -LiteralPath $d -Recurse -Force -ErrorAction SilentlyContinue }
        }
        It 'refuses a file of the wrong size (a cut download or a page of an error) and removes it' {
            $d = New-BrainTemp
            try {
                $f = Join-Path $d 'm.gguf'; Write-Bytes $f 4000
                { Assert-BrainFile -Path $f -Sha256 ('a' * 64) -Size 5000 } | Should -Throw '*not the pinned*'
                Test-Path -LiteralPath $f | Should -BeFalse
                { Assert-BrainFile -Path $f -Sha256 ('a' * 64) -Size 5000 } | Should -Throw '*missing*'
            } finally { Remove-Item -LiteralPath $d -Recurse -Force -ErrorAction SilentlyContinue }
        }
        It 'resumes a partial download from its size, and starts again when the partial file is larger than the whole' {
            $d = New-BrainTemp
            try {
                $part = Join-Path $d 'm.gguf.part'
                Get-ResumeOffset -PartPath $part -Size 1000 | Should -Be 0
                Write-Bytes $part 400
                Get-ResumeOffset -PartPath $part -Size 1000 | Should -Be 400
                Get-ResumeOffset -PartPath $part -Size 300 | Should -Be 0
            } finally { Remove-Item -LiteralPath $d -Recurse -Force -ErrorAction SilentlyContinue }
        }
    }
    Context 'what is run' {
        It 'puts the model on 127.0.0.1, with no web page, one stream, and the physical cores' {
            $a = Get-BrainArgs -ModelPath 'C:\m\model.gguf' -Threads 8 -Port 8190 -Alias 'bonsai-2-27b'
            $a[($a.IndexOf('--host') + 1)] | Should -Be '127.0.0.1'
            $a[($a.IndexOf('--port') + 1)] | Should -Be '8190'
            $a[($a.IndexOf('-t') + 1)] | Should -Be '8'
            $a[($a.IndexOf('-m') + 1)] | Should -Be 'C:\m\model.gguf'
            $a | Should -Contain '--no-webui'
            $a | Should -Not -Contain '0.0.0.0'
            $a[($a.IndexOf('-np') + 1)] | Should -Be '1'
        }
        It 'gives it no secret: the environment is a TEMP and nothing else' {
            $e = Get-BrainEnv -TempDir 'C:\t'
            ($e.Keys | Sort-Object) -join ' ' | Should -Be 'TEMP TMP'
        }
        It 'checks the program against a pinned SHA256SUMS.txt, every file it lists, and refuses a changed one' {
            $d = New-BrainTemp
            try {
                Write-Bytes (Join-Path $d 'llama-server.exe') 300; Write-Bytes (Join-Path $d 'ggml.dll') 200
                $lines = foreach ($n in 'ggml.dll', 'llama-server.exe') { "$((Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $d $n)).Hash.ToLower())  $n" }
                [System.IO.File]::WriteAllText((Join-Path $d 'SHA256SUMS.txt'), (($lines -join "`n") + "`n"))
                $pin = (Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $d 'SHA256SUMS.txt')).Hash.ToLower()
                $exe = Join-Path $d 'llama-server.exe'
                (Test-BrainBinary -ExePath $exe -Pin $pin).Ok | Should -BeTrue
                (Test-BrainBinary -ExePath $exe -Pin '').Pinned | Should -BeFalse
                (Test-BrainBinary -ExePath $exe -Pin ('0' * 64)).Ok | Should -BeFalse
                Add-Content -LiteralPath (Join-Path $d 'ggml.dll') -Value 'x'
                $r = Test-BrainBinary -ExePath $exe -Pin $pin
                $r.Ok | Should -BeFalse
                $r.Detail | Should -BeLike '*ggml.dll*'
            } finally { Remove-Item -LiteralPath $d -Recurse -Force -ErrorAction SilentlyContinue }
        }
        It 'runs the program''s --version with its input closed and a time limit, and says if it is not a program' -Skip:(-not $script:OnWindows) {
            $d = New-BrainTemp
            try {
                $r = Test-LlamaServerRuns -ExePath (Join-Path $env:SystemRoot 'System32\whoami.exe') -TempDir $d
                $r.Ok | Should -BeFalse -Because 'whoami does not know --version'
                (Test-LlamaServerRuns -ExePath (Join-Path $d 'missing.exe') -TempDir $d).Ok | Should -BeFalse
            } finally { Remove-Item -LiteralPath $d -Recurse -Force -ErrorAction SilentlyContinue }
        }
    }
    Context 'review fixes (4 December 2026)' {
        It 'refuses a 206 that does not start where it was asked, or does not name the pinned total' {
            Test-ContentRange -Header 'bytes 100-999/1000' -Have 100 -Size 1000 | Should -BeTrue
            Test-ContentRange -Header 'bytes 0-999/1000' -Have 100 -Size 1000 | Should -BeFalse
            Test-ContentRange -Header 'bytes 100-999/2000' -Have 100 -Size 1000 | Should -BeFalse
            Test-ContentRange -Header 'bytes 100-1999/1000' -Have 100 -Size 1000 | Should -BeFalse
            Test-ContentRange -Header '' -Have 100 -Size 1000 | Should -BeFalse
            Test-ContentRange -Header $null -Have 0 -Size 1000 | Should -BeFalse
        }
        It 'follows a redirect only to https (plain http only loopback to loopback)' {
            Test-RedirectAllowed -From ([uri]'https://a.example/x') -To ([uri]'https://b.example/y') | Should -BeTrue
            Test-RedirectAllowed -From ([uri]'https://a.example/x') -To ([uri]'http://b.example/y') | Should -BeFalse
            Test-RedirectAllowed -From ([uri]'https://a.example/x') -To ([uri]'http://127.0.0.1:5/y') | Should -BeFalse
            Test-RedirectAllowed -From ([uri]'http://127.0.0.1:5/x') -To ([uri]'http://127.0.0.1:5/y') | Should -BeTrue
            Test-RedirectAllowed -From ([uri]'http://127.0.0.1:5/x') -To ([uri]'http://evil.example/y') | Should -BeFalse
        }
        It 'refuses a dll or program in the folder that SHA256SUMS.txt does not list' {
            $d = New-BrainTemp
            try {
                Write-Bytes (Join-Path $d 'llama-server.exe') 300
                $line = "$((Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $d 'llama-server.exe')).Hash.ToLower())  llama-server.exe"
                [System.IO.File]::WriteAllText((Join-Path $d 'SHA256SUMS.txt'), "$line`n")
                $pin = (Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $d 'SHA256SUMS.txt')).Hash.ToLower()
                $exe = Join-Path $d 'llama-server.exe'
                (Test-BrainBinary -ExePath $exe -Pin $pin).Ok | Should -BeTrue
                Write-Bytes (Join-Path $d 'planted.dll') 10
                $r = Test-BrainBinary -ExePath $exe -Pin $pin
                $r.Ok | Should -BeFalse
                $r.Detail | Should -BeLike '*planted.dll*'
            } finally { Remove-Item -LiteralPath $d -Recurse -Force -ErrorAction SilentlyContinue }
        }
        It 'empties the folder claude.exe starts in every time' {
            $data = Join-Path ([System.IO.Path]::GetTempPath()) ('fd-login-' + [guid]::NewGuid().ToString('N'))
            New-Item -ItemType Directory -Path $data | Out-Null
            try {
                $dir = Get-ClaudeWorkDir -DataDir $data
                Set-Content -LiteralPath (Join-Path $dir 'stale.txt') -Value 'x'
                New-Item -ItemType Directory -Path (Join-Path $dir 'sub') | Out-Null
                $again = Get-ClaudeWorkDir -DataDir $data
                @(Get-ChildItem -LiteralPath $again -Force).Count | Should -Be 0
            } finally { Remove-Item -LiteralPath $data -Recurse -Force -ErrorAction SilentlyContinue }
        }
        It 'says who holds the brain port: ours, another program, or nobody (never ours when the system does not say)' {
            Mock Get-PortOwnerPid { @(4242) }
            Test-BrainListener -Port 8190 -ChildPid 4242 | Should -Be 'ours'
            Test-BrainListener -Port 8190 -ChildPid 1 | Should -Be 'other'
            Mock Get-PortOwnerPid { @(4242, 7) }
            Test-BrainListener -Port 8190 -ChildPid 4242 | Should -Be 'other'
            Mock Get-PortOwnerPid { @() }
            Test-BrainListener -Port 8190 -ChildPid 4242 | Should -Be 'none'
        }
        It 'switches the card on with ONE write when it is off, and writes nothing when it is already on' {
            $script:Puts = 0
            Mock Invoke-AgentPanel {
                if ($Method -eq 'PUT') { $script:Puts++; return @{ Code = 200; Body = '{}' } }
                return @{ Code = 200; Body = $script:CardJson }
            }
            $script:CardJson = '{"providers":[{"id":"llamacpp","enabled":false,"baseUrl":""}]}'
            (Connect-BrainCard -AgentPort 4230 -Token 't' -BrainPort 8190 -Alias 'a') | Should -BeLike 'connected*'
            $script:Puts | Should -Be 1
            $script:Puts = 0
            $script:CardJson = '{"providers":[{"id":"llamacpp","enabled":true,"baseUrl":"http://127.0.0.1:8190/v1"}]}'
            (Connect-BrainCard -AgentPort 4230 -Token 't' -BrainPort 8190 -Alias 'a') | Should -BeLike 'connected*already on*'
            $script:Puts | Should -Be 0
        }
        It 'leaves a card that is on and points elsewhere alone, and does not switch it off at stop' {
            $script:Puts = 0
            Mock Invoke-AgentPanel {
                if ($Method -eq 'PUT') { $script:Puts++; return @{ Code = 200; Body = '{}' } }
                return @{ Code = 200; Body = '{"providers":[{"id":"llamacpp","enabled":true,"baseUrl":"http://127.0.0.1:9999/v1"}]}' }
            }
            (Connect-BrainCard -AgentPort 4230 -Token 't' -BrainPort 8190 -Alias 'a') | Should -BeLike 'NOT connected*'
            (Disconnect-BrainCard -AgentPort 4230 -Token 't' -BrainPort 8190) | Should -BeLike '*left alone*'
            $script:Puts | Should -Be 0
        }
        It 'switches the card off at stop when it points at the brain' {
            $script:Puts = 0
            Mock Invoke-AgentPanel {
                if ($Method -eq 'PUT') { $script:Puts++; return @{ Code = 200; Body = '{}' } }
                return @{ Code = 200; Body = '{"providers":[{"id":"llamacpp","enabled":true,"baseUrl":"http://127.0.0.1:8190/v1"}]}' }
            }
            (Disconnect-BrainCard -AgentPort 4230 -Token 't' -BrainPort 8190) | Should -BeLike '*is off*'
            $script:Puts | Should -Be 1
        }
        It 'ships a probe catalogue for a tiny model and knows the probe command' {
            $c = Get-BrainCatalog -Path (Join-Path $script:Here 'brain-probe.json')
            $c.Size | Should -BeLessThan 5000000
            Resolve-BrainAction -Action 'probe' | Should -Be 'probe'
        }
        It 'offers the brain only when there is a llama-server.exe, disconnects without needing the process, and tests the model before the download' {
            $text = [System.IO.File]::ReadAllText((Join-Path $script:Here 'freeduet.ps1'))
            $offer = [regex]::Match($text, '(?s)function Get-BrainOffer \{.*?\n\}\n').Value
            $offer | Should -BeLike '*Get-BrainServer*'
            $stop = [regex]::Match($text, '(?s)function Stop-BrainPart \{.*?\n\}\n').Value
            $stop.IndexOf('Disconnect-BrainCard') | Should -BeLessThan $stop.IndexOf('Test-OurProcess -Entry $State.brain')
            $stop | Should -BeLike '*Disconnect-BrainCard*'
            $install = $text.Substring($text.IndexOf("'install' {"))
            $install.IndexOf('Invoke-BrainProbe') | Should -BeLessThan $install.IndexOf('Invoke-BrainDownload')
        }
    }
}

Describe 'the members'' browser-only computers (D310)' {
    BeforeAll {
        $script:Settings = New-TestSettings
        $script:Settings | Add-Member -NotePropertyName ComputersPort -NotePropertyValue 4400
        $script:Settings | Add-Member -NotePropertyName Computers -NotePropertyValue ([pscustomobject]@{ Enabled = $true; Reason = '' })
        $script:Map = New-TestMap
    }

    Context 'when they are on' {
        It 'points the server at the supervisor with its secret and says browser-only; never a shared computer or token' {
            $e = Get-ServerEnv -Settings $script:Settings -Map $script:Map
            $e['FREEDUET_COMPUTERS'] | Should -Be 'browser-only'
            $e['COMPUTER_SUPERVISOR_URL'] | Should -Be 'http://127.0.0.1:4400'
            $e['SUPERVISOR_TOKEN'] | Should -Be $script:Map['SUPERVISOR_TOKEN']
            $e.ContainsKey('AGENT_COMPUTER_URL') | Should -BeFalse
            $e.ContainsKey('COMPUTER_TOKEN') | Should -BeFalse
        }
        It 'gives the supervisor its secret and its folders and nothing of the database, the vault or a model' {
            $e = Get-ComputersEnv -Settings $script:Settings -Map $script:Map
            (@($e.Keys) | Sort-Object) -join ',' | Should -Be 'AGENT_COMPUTER_DIR,COMPUTER_NAMESPACE,FREEDUET_COMPUTERS_DIR,PORT,SUPERVISOR_TOKEN,TEMP,TMP'
            $e['PORT'] | Should -Be '4400'
            $e['FREEDUET_COMPUTERS_DIR'] | Should -Be 'D:\fd\data\computers'
            $e['AGENT_COMPUTER_DIR'] | Should -Be 'C:\fd\openbot\agent-computer'
            foreach ($name in 'DATABASE_URL', 'KEY_ENCRYPTION_KEY', 'POSTGRES_PASSWORD', 'ANTHROPIC_API_KEY', 'FREEDUET_INSTALL_SECRET', 'WORKER_SHARED_SECRET', 'AGENT_TOOL_TOKEN') {
                $e.ContainsKey($name) | Should -BeFalse -Because "$name is not the supervisor's"
            }
        }
        It 'gives the learning key to agent-freeduet and the server, and to nothing else (D435)' {
            $key = $script:Map['FREEDUET_LEARNING_KEY']
            $key | Should -Not -BeNullOrEmpty
            (Get-AgentEnv -Settings $script:Settings -Map $script:Map)['FREEDUET_LEARNING_KEY'] | Should -Be $key
            (Get-ServerEnv -Settings $script:Settings -Map $script:Map)['FREEDUET_LEARNING_KEY'] | Should -Be $key
            foreach ($e in (Get-WorkerEnv -Settings $script:Settings -Map $script:Map), (Get-ComputersEnv -Settings $script:Settings -Map $script:Map)) {
                $e.ContainsKey('FREEDUET_LEARNING_KEY') | Should -BeFalse
            }
        }
        It 'gives the connections key to agent-freeduet and to no other service, and never to a computer (D382)' {
            $key = $script:Map['FREEDUET_CONNECTIONS_KEY']
            $key | Should -Not -BeNullOrEmpty
            (Get-AgentEnv -Settings $script:Settings -Map $script:Map)['FREEDUET_CONNECTIONS_KEY'] | Should -Be $key
            foreach ($e in (Get-ServerEnv -Settings $script:Settings -Map $script:Map), (Get-WorkerEnv -Settings $script:Settings -Map $script:Map), (Get-ComputersEnv -Settings $script:Settings -Map $script:Map)) {
                $e.ContainsKey('FREEDUET_CONNECTIONS_KEY') | Should -BeFalse
                (@($e.Values) | Where-Object { "$_" -eq $key }).Count | Should -Be 0
            }
        }
        It 'keeps the supervisor''s secret out of the worker and out of agent-freeduet' {
            (Get-WorkerEnv -Settings $script:Settings -Map $script:Map).ContainsKey('SUPERVISOR_TOKEN') | Should -BeFalse
            (Get-AgentEnv -Settings $script:Settings -Map $script:Map).ContainsKey('SUPERVISOR_TOKEN') | Should -BeFalse
        }
    }

    Context 'when they are off' {
        It 'says none and gives the server no supervisor address and no secret' {
            $off = New-TestSettings
            $off | Add-Member -NotePropertyName Computers -NotePropertyValue ([pscustomobject]@{ Enabled = $false; Reason = 'x' })
            $e = Get-ServerEnv -Settings $off -Map $script:Map
            $e['FREEDUET_COMPUTERS'] | Should -Be 'none'
            $e.ContainsKey('COMPUTER_SUPERVISOR_URL') | Should -BeFalse
            $e.ContainsKey('SUPERVISOR_TOKEN') | Should -BeFalse
        }
    }

    Context 'the plan' {
        It 'is on only when Chrome and the computer''s packages are there, and off at the person''s word' {
            (Get-ComputersPlan -Mode 'auto' -ChromeFound $true -PackagesFound $true -ComputerDir 'C:\x').Enabled | Should -BeTrue
            (Get-ComputersPlan -Mode '' -ChromeFound $true -PackagesFound $true -ComputerDir 'C:\x').Enabled | Should -BeTrue
            (Get-ComputersPlan -Mode 'off' -ChromeFound $true -PackagesFound $true -ComputerDir 'C:\x').Enabled | Should -BeFalse
            $noChrome = Get-ComputersPlan -Mode 'auto' -ChromeFound $false -PackagesFound $true -ComputerDir 'C:\x'
            $noChrome.Enabled | Should -BeFalse
            $noChrome.Reason | Should -BeLike '*Chrome*'
            $noPackages = Get-ComputersPlan -Mode 'auto' -ChromeFound $true -PackagesFound $false -ComputerDir 'C:\x'
            $noPackages.Enabled | Should -BeFalse
            $noPackages.Reason | Should -BeLike '*bun install*C:\x*'
            { Get-ComputersPlan -Mode 'sometimes' -ChromeFound $true -PackagesFound $true -ComputerDir 'C:\x' } | Should -Throw '*auto or off*'
        }
        It 'looks for Chrome where the computer itself looks (the standard folders), and finds a file there' {
            $candidates = Get-ChromeCandidates -Environment @{ LOCALAPPDATA = 'C:\u\AppData\Local'; ProgramFiles = 'C:\Program Files'; 'ProgramFiles(x86)' = 'C:\Program Files (x86)'; HOMEDRIVE = 'C:' }
            $candidates | Should -Contain (Join-Path 'C:\Program Files' 'Google\Chrome\Application\chrome.exe')
            $candidates | Should -Contain (Join-Path 'C:\u\AppData\Local' 'Google\Chrome\Application\chrome.exe')
            $file = Join-Path ([System.IO.Path]::GetTempPath()) ('fd-chrome-' + [guid]::NewGuid().ToString('N') + '.exe')
            try {
                Test-ChromeInstalled -Candidates @($file) | Should -BeFalse
                [System.IO.File]::WriteAllText($file, 'x')
                Test-ChromeInstalled -Candidates @($file) | Should -BeTrue
            } finally { Remove-Item -LiteralPath $file -Force -ErrorAction SilentlyContinue }
        }
        It 'D314: Edge is looked for where Playwright''s msedge channel looks, and the registry is not asked' {
            $environment = @{ LOCALAPPDATA = 'C:\u\AppData\Local'; ProgramFiles = 'C:\Program Files'; 'ProgramFiles(x86)' = 'C:\Program Files (x86)'; HOMEDRIVE = 'C:' }
            $candidates = Get-EdgeCandidates -Environment $environment
            $candidates | Should -Contain (Join-Path 'C:\Program Files (x86)' 'Microsoft\Edge\Application\msedge.exe')
            $candidates | Should -Contain (Join-Path 'C:\Program Files' 'Microsoft\Edge\Application\msedge.exe')
            @($candidates | Where-Object { $_ -notlike '*\Microsoft\Edge\Application\msedge.exe' }).Count | Should -Be 0
            # The same prefixes, in the same order, as for Chrome.
            @($candidates | ForEach-Object { $_ -replace '\\Microsoft\\Edge\\Application\\msedge\.exe$', '' }) -join '|' |
                Should -Be (@(Get-ChromeCandidates -Environment $environment | ForEach-Object { $_ -replace '\\Google\\Chrome\\Application\\chrome\.exe$', '' }) -join '|')
            $file = Join-Path ([System.IO.Path]::GetTempPath()) ('fd-edge-' + [guid]::NewGuid().ToString('N') + '.exe')
            try {
                Test-EdgeInstalled -Candidates @($file) | Should -BeFalse
                [System.IO.File]::WriteAllText($file, 'x')
                Test-EdgeInstalled -Candidates @($file) | Should -BeTrue
            } finally { Remove-Item -LiteralPath $file -Force -ErrorAction SilentlyContinue }
        }
        It 'D314: discovery order is Chrome, then Edge, then none' {
            $dir = Join-Path ([System.IO.Path]::GetTempPath()) ('fd-browsers-' + [guid]::NewGuid().ToString('N'))
            New-Item -ItemType Directory -Path $dir | Out-Null
            $chrome = Join-Path $dir 'chrome.exe'; $edge = Join-Path $dir 'msedge.exe'; $missing = Join-Path $dir 'none.exe'
            try {
                Get-LocalBrowser -ChromeCandidates @($missing) -EdgeCandidates @($missing) | Should -BeNullOrEmpty
                [System.IO.File]::WriteAllText($edge, 'x')
                Get-LocalBrowser -ChromeCandidates @($missing) -EdgeCandidates @($edge) | Should -Be 'msedge'
                [System.IO.File]::WriteAllText($chrome, 'x')
                Get-LocalBrowser -ChromeCandidates @($chrome) -EdgeCandidates @($edge) | Should -Be 'chrome'
            } finally { Remove-Item -LiteralPath $dir -Recurse -Force -ErrorAction SilentlyContinue }
        }
        It 'D314: the plan picks Chrome first, Edge when Chrome is missing, and names both when neither is there' {
            (Get-ComputersPlan -Mode 'auto' -ChromeFound $true -EdgeFound $true -PackagesFound $true -ComputerDir 'C:\x').Browser | Should -Be 'chrome'
            (Get-ComputersPlan -Mode 'auto' -ChromeFound $true -PackagesFound $true -ComputerDir 'C:\x').Browser | Should -Be 'chrome'
            $edge = Get-ComputersPlan -Mode 'auto' -ChromeFound $false -EdgeFound $true -PackagesFound $true -ComputerDir 'C:\x'
            $edge.Enabled | Should -BeTrue
            $edge.Browser | Should -Be 'msedge'
            $none = Get-ComputersPlan -Mode 'auto' -ChromeFound $false -EdgeFound $false -PackagesFound $true -ComputerDir 'C:\x'
            $none.Enabled | Should -BeFalse
            $none.Reason | Should -BeLike '*Google Chrome*'
            $none.Reason | Should -BeLike '*Microsoft Edge*'
            (Get-ComputersPlan -Mode 'off' -ChromeFound $false -EdgeFound $true -PackagesFound $true -ComputerDir 'C:\x').Enabled | Should -BeFalse
            (Get-BrowserName -Browser 'msedge') | Should -Be 'Microsoft Edge'
            (Get-BrowserName -Browser 'chrome') | Should -Be 'Google Chrome'
        }
        It 'D314: the supervisor is told which browser, and only chrome or msedge' {
            $edgeSettings = New-TestSettings
            $edgeSettings | Add-Member -NotePropertyName ComputersPort -NotePropertyValue 4400
            $edgeSettings | Add-Member -NotePropertyName Computers -NotePropertyValue ([pscustomobject]@{ Enabled = $true; Reason = ''; Browser = 'msedge' })
            (Get-ComputersEnv -Settings $edgeSettings -Map $script:Map)['COMPUTER_LOCAL_BROWSER'] | Should -Be 'msedge'
            $edgeSettings.Computers.Browser = 'chrome'
            (Get-ComputersEnv -Settings $edgeSettings -Map $script:Map)['COMPUTER_LOCAL_BROWSER'] | Should -Be 'chrome'
        }
        It 'has its own default port, which is not one of the others' {
            $script:DefaultPorts.Computers | Should -Be 4300
            @($script:DefaultPorts.Values | Select-Object -Unique).Count | Should -Be $script:DefaultPorts.Count
            (Resolve-Port 0 @{} 'computersPort' $null $script:DefaultPorts.Computers) | Should -Be 4300
            (Resolve-Port 0 @{ computersPort = 4410 } 'computersPort' $null $script:DefaultPorts.Computers) | Should -Be 4410
        }
    }

    Context 'what the launcher starts' {
        It 'starts a member''s computer never: only the supervisor, which starts one when a tool call asks' {
            $text = [System.IO.File]::ReadAllText((Join-Path $script:Here 'freeduet.ps1'))
            $names = @([regex]::Matches($text, "Start-Part [^\r\n]*-Name '([a-z]+)'") | ForEach-Object { $_.Groups[1].Value } | Sort-Object)
            $names -join ',' | Should -Be 'agent,computers,server,worker'
            $text | Should -BeLike "*'--no-env-file', 'src/native.ts'*"
            # The computer's own entry point is named only in the list of sources that must exist, never as a program to run.
            foreach ($line in ($text -split "`n")) { if ($line -like '*Start-Part*') { $line | Should -Not -BeLike '*agent-computer*' } }
        }
        It 'ends the computers first on stop, so the tree below them is gone before the rest' {
            $text = [System.IO.File]::ReadAllText((Join-Path $script:Here 'freeduet.ps1'))
            $text | Should -BeLike "*`$parts = @('brain', 'computers', 'worker', 'agent', 'server')*"
        }
    }
}

Describe 'LFM2.5 as the first brain on PCs with 32 GB (D312)' {
    BeforeAll {
        function New-LfmTemp { $d = Join-Path ([System.IO.Path]::GetTempPath()) ('fd-lfm-' + [guid]::NewGuid().ToString('N')); New-Item -ItemType Directory -Path $d | Out-Null; return $d }
    }
    Context 'the choice by memory and the override' {
        It 'gives LFM2.5 from 32 GB (decimal), Bonsai from 16 GB, and nothing below' {
            Resolve-BrainModel -Bytes ([int64]32000000000) -Override '' | Should -Be 'lfm'
            Resolve-BrainModel -Bytes ([int64]34300000000) -Override '' | Should -Be 'lfm' -Because 'a 32 GB PC reports about 34 billion bytes'
            Resolve-BrainModel -Bytes ([int64]137000000000) -Override 'auto' | Should -Be 'lfm' -Because 'a 128 GB PC'
            Resolve-BrainModel -Bytes ([int64]31999999999) -Override '' | Should -Be 'bonsai'
            Resolve-BrainModel -Bytes ([int64]17100000000) -Override '' | Should -Be 'bonsai' -Because 'a 16 GB PC'
            Resolve-BrainModel -Bytes ([int64]16000000000) -Override '' | Should -Be 'bonsai'
            Resolve-BrainModel -Bytes ([int64]15999999999) -Override '' | Should -BeNullOrEmpty
            Resolve-BrainModel -Bytes ([int64]8500000000) -Override '' | Should -BeNullOrEmpty
            Resolve-BrainModel -Bytes $null -Override '' | Should -BeNullOrEmpty
        }
        It 'lets the person choose either one, whatever the memory, and refuses any other word' {
            Resolve-BrainModel -Bytes ([int64]137000000000) -Override 'bonsai' | Should -Be 'bonsai'
            Resolve-BrainModel -Bytes ([int64]17100000000) -Override 'LFM' | Should -Be 'lfm'
            Resolve-BrainModel -Bytes $null -Override 'lfm' | Should -Be 'lfm'
            { Resolve-BrainModel -Bytes ([int64]137000000000) -Override 'gpt' } | Should -Throw '*not a brain model*'
        }
        It 'asks 32 GB for LFM2.5 and 16 GB for Bonsai when the person chooses' {
            Get-BrainModelMinRam -Model 'lfm' | Should -Be 32000000000
            Get-BrainModelMinRam -Model 'bonsai' | Should -Be 16000000000
        }
        It 'never says the two limits differently from the code: the install and the offer use the model''s own limit' {
            $text = [System.IO.File]::ReadAllText((Join-Path $script:Here 'freeduet.ps1'))
            $offer = [regex]::Match($text, '(?s)function Get-BrainOffer \{.*?\n\}\n').Value
            $offer | Should -BeLike '*Get-BrainModelMinRam*'
            $install = $text.Substring($text.IndexOf("'install' {"))
            $install.Substring(0, $install.IndexOf("'verify' {")) | Should -BeLike '*Get-BrainModelMinRam*'
            $offer | Should -Not -BeLike '*about 6 GB*'
        }
    }
    Context 'the pinned entry' {
        It 'pins an https address at a commit, the exact file, its size and its SHA-256, for mainline llama-server' {
            $c = Get-BrainCatalog -Path (Join-Path $script:Here 'brain-model-lfm25.json')
            $c.Engine | Should -Be 'mainline'
            $c.File | Should -Be 'LFM2.5-24B-A2B-Q4_K_M.gguf'
            $c.Url | Should -Be 'https://huggingface.co/LiquidAI/LFM2.5-24B-A2B-GGUF/resolve/f97fc8a443da86c71818adf91baecde5b7ef4c50/LFM2.5-24B-A2B-Q4_K_M.gguf'
            $c.Sha256 | Should -Be 'd3334405b96228eb9908cdebb5c6194908f2da64282bda852afc3a3910c64e7d'
            $c.Size | Should -Be 14526258464
        }
        It 'keeps Bonsai on the fork''s program' {
            (Get-BrainCatalog -Path (Join-Path $script:Here 'brain-model.json')).Engine | Should -Be 'fork'
        }
        It 'treats a catalogue with no engine as the fork, and refuses an engine that is not known' {
            $d = New-LfmTemp
            try {
                $j = @{ name = 'n'; alias = 'a'; file = 'm.gguf'; url = 'https://example.org/m.gguf'; sha256 = ('a' * 64); size = 10 }
                $p = Join-Path $d 'c.json'
                [System.IO.File]::WriteAllText($p, ($j | ConvertTo-Json))
                (Get-BrainCatalog -Path $p).Engine | Should -Be 'fork'
                $j['engine'] = 'mainline'; [System.IO.File]::WriteAllText($p, ($j | ConvertTo-Json))
                (Get-BrainCatalog -Path $p).Engine | Should -Be 'mainline'
                $j['engine'] = 'cuda'; [System.IO.File]::WriteAllText($p, ($j | ConvertTo-Json))
                { Get-BrainCatalog -Path $p } | Should -Throw '*engine*'
            } finally { Remove-Item -LiteralPath $d -Recurse -Force -ErrorAction SilentlyContinue }
        }
        It 'refuses a downloaded file with the wrong hash and removes it (the new entry''s own hash)' {
            $d = New-LfmTemp
            try {
                $c = Get-BrainCatalog -Path (Join-Path $script:Here 'brain-model-lfm25.json')
                $f = Join-Path $d $c.File
                [System.IO.File]::WriteAllBytes($f, (New-Object byte[] 5000))
                { Assert-BrainFile -Path $f -Sha256 $c.Sha256 -Size 5000 } | Should -Throw '*does not match its pinned SHA-256*'
                Test-Path -LiteralPath $f | Should -BeFalse
                [System.IO.File]::WriteAllBytes($f, (New-Object byte[] 5000))
                { Assert-BrainFile -Path $f -Sha256 $c.Sha256 -Size $c.Size } | Should -Throw '*not the pinned*'
                Test-Path -LiteralPath $f | Should -BeFalse
            } finally { Remove-Item -LiteralPath $d -Recurse -Force -ErrorAction SilentlyContinue }
        }
    }
    Context 'what is run' {
        It 'starts mainline with the chat template, reasoning off, 32768 tokens, on 127.0.0.1 only, and the cores as threads' {
            $a = Get-BrainArgs -ModelPath 'C:\m\lfm.gguf' -Threads 16 -Port 8190 -Alias 'lfm2.5-24b-a2b' -Engine 'mainline'
            $a | Should -Contain '--jinja'
            $a[($a.IndexOf('--reasoning-budget') + 1)] | Should -Be '0'
            $a[($a.IndexOf('-c') + 1)] | Should -Be '32768'
            $a[($a.IndexOf('-t') + 1)] | Should -Be '16'
            $a[($a.IndexOf('--host') + 1)] | Should -Be '127.0.0.1'
            $a | Should -Contain '--no-webui'
            $a | Should -Not -Contain '0.0.0.0'
            $a | Should -Not -Contain '--reasoning' -Because 'that is the fork''s flag'
            $a | Should -Not -Contain '--cache-ram'
        }
        It 'leaves the fork''s command line as it was' {
            $a = Get-BrainArgs -ModelPath 'C:\m\b.gguf' -Threads 8 -Port 8190 -Alias 'bonsai-2-27b'
            ($a -join ' ') | Should -Be '-m C:\m\b.gguf -t 8 -c 4096 -ub 256 -np 1 --cache-ram 0 --ctx-checkpoints 1 --reasoning off --host 127.0.0.1 --port 8190 --no-webui --alias bonsai-2-27b'
        }
    }
    Context 'the words the person reads' {
        It 'says the revenue limit in one sentence, with how to choose Bonsai, for LFM2.5 only' {
            $t = Get-BrainLicenceSentence -Model 'lfm'
            $t | Should -BeLike '*10 million US dollars*'
            $t | Should -BeLike '*-BrainModel bonsai*'
            Get-BrainLicenceSentence -Model 'bonsai' | Should -BeNullOrEmpty
        }
        It 'puts the offer''s size and name from the catalogue, so it follows the choice' {
            $text = [System.IO.File]::ReadAllText((Join-Path $script:Here 'freeduet.ps1'))
            $offer = [regex]::Match($text, '(?s)function Get-BrainOffer \{.*?\n\}\n').Value
            $offer | Should -BeLike '*Spec.Size*'
            $offer | Should -BeLike '*Get-BrainLicenceSentence*'
        }
        It 'knows the new settings as config keys' {
            foreach ($k in 'brainModel', 'llamaServerMainline', 'llamaServerMainlineSha256') { $script:ConfigKeys | Should -Contain $k }
        }
    }
}
