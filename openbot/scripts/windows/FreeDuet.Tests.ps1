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

    function New-TestSettings {
        return [pscustomobject]@{
            OpenbotRoot  = 'C:\fd\openbot'
            DataDir      = 'C:\Users\p\AppData\Local\FreeDuet'
            TempDir      = 'C:\Users\p\AppData\Local\FreeDuet\tmp'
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
        foreach ($name in 'POSTGRES_PASSWORD', 'KEY_ENCRYPTION_KEY', 'WORKER_SHARED_SECRET', 'MANAGED_AGENT_TOKEN', 'AGENT_TOOL_TOKEN', 'FREEDUET_LOCAL_KEY', 'FREEDUET_INSTALL_SECRET') {
            $made | Should -Contain $name
            $map[$name] | Should -Not -BeNullOrEmpty
        }
        $map['FREEDUET_INTELLIGENCE'] | Should -Be 'off'
        # The server's own shape checks: the install secret is [A-Za-z0-9_-]{32,256}, the vault key is 32 bytes of base64.
        $map['FREEDUET_INSTALL_SECRET'] | Should -Match '^[A-Za-z0-9_-]{32,256}$'
        [Convert]::FromBase64String($map['KEY_ENCRYPTION_KEY']).Length | Should -Be 32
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
        $e['CLAUDE_CONFIG_DIR'] | Should -Be 'C:\Users\p\AppData\Local\FreeDuet\claude'
        $e['TEMP'] | Should -Be 'C:\Users\p\AppData\Local\FreeDuet\tmp'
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
    It 'is stopped only when it is ours: the same id with another start time is not' {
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
    It 'ends with its job: the process and what it started, after the launcher is gone' {
        $log = Join-Path ([System.IO.Path]::GetTempPath()) ("fd-job-" + [guid]::NewGuid().ToString('N'))
        $jobName = 'FreeDuet-test-' + [guid]::NewGuid().ToString('N').Substring(0, 12)
        $child = Start-Child -Exe (Join-Path $env:SystemRoot 'System32\cmd.exe') -ArgumentList @('/c', 'ping -n 120 127.0.0.1 > nul') -WorkingDirectory ([System.IO.Path]::GetTempPath()) `
            -Environment @{} -OutLog "$log.out" -ErrLog "$log.err"
        try {
            Add-ToJob -JobName $jobName -Process $child | Should -BeTrue
            $grandchildren = @()
            for ($i = 0; $i -lt 20 -and $grandchildren.Count -eq 0; $i++) {
                Start-Sleep -Milliseconds 250
                $grandchildren = @(Get-CimInstance Win32_Process -Filter "ParentProcessId = $($child.Id)" | ForEach-Object { $_.ProcessId })
            }
            $grandchildren.Count | Should -BeGreaterThan 0
            Stop-FreeDuetJob -JobName $jobName | Should -BeTrue
            Start-Sleep -Milliseconds 800
            $child.HasExited | Should -BeTrue
            foreach ($id in $grandchildren) { Get-Process -Id $id -ErrorAction SilentlyContinue | Should -BeNullOrEmpty }
            Stop-FreeDuetJob -JobName $jobName | Should -BeFalse   # nothing is left in it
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
