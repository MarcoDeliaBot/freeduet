# D293: the Claude Code native build for Windows, pinned to a version, no login. It FAILS CLOSED: nothing of the
# program runs before it is checked. Order: the release manifest and its signature are fetched; the signature is
# checked with Git's gpg against the release key's published fingerprint (a missing gpg, a wrong fingerprint or a bad
# signature stops the job); the manifest must hold a win32-x64 checksum; the program is downloaded from the same
# release folder and its SHA-256 must equal that checksum. Only then is it put in place and started (`--version`).
# The vendor's install script is not run: it would start the unchecked program. Nothing here reads or writes a
# credential. Sets FREEDUET_REAL_CLAUDE_BIN for the next steps of the job (through GITHUB_ENV).
param([Parameter(Mandatory = $true)][string]$Version)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$repo = 'https://downloads.claude.ai/claude-code-releases'
$fingerprint = '31DDDE24DDFAB679F42D7BD2BAA929FF1A7ECACE'
$dir = Join-Path $env:RUNNER_TEMP 'claude-manifest'
New-Item -ItemType Directory -Force -Path $dir | Out-Null

# 1. The signed manifest.
$gpg = 'C:\Program Files\Git\usr\bin\gpg.exe'
if (-not (Test-Path $gpg)) { throw 'gpg.exe is not on this runner: the manifest signature cannot be checked, so nothing is installed' }
Invoke-WebRequest -Uri "$repo/$Version/manifest.json" -OutFile (Join-Path $dir 'manifest.json')
Invoke-WebRequest -Uri "$repo/$Version/manifest.json.sig" -OutFile (Join-Path $dir 'manifest.json.sig')
Invoke-WebRequest -Uri 'https://downloads.claude.ai/keys/claude-code.asc' -OutFile (Join-Path $dir 'claude-code.asc')
# Git's gpg is an MSYS program: it wants POSIX paths (D:\a\x -> /d/a/x).
$posix = { param($p) ($p -replace '\\', '/') -replace '^([A-Za-z]):', { '/' + $_.Groups[1].Value.ToLower() } }
$home_ = Join-Path $dir 'gnupg'
New-Item -ItemType Directory -Force -Path $home_ | Out-Null
$env:GNUPGHOME = & $posix $home_
& $gpg --batch --import (& $posix (Join-Path $dir 'claude-code.asc')) 2>&1 | Out-Host
if ($LASTEXITCODE -ne 0) { throw 'the release key could not be imported' }
$out = & $gpg --batch --with-colons --fingerprint security@anthropic.com 2>&1 | Out-String
if ($out -notmatch $fingerprint) { throw 'the release key has not the published fingerprint' }
& $gpg --batch --verify (& $posix (Join-Path $dir 'manifest.json.sig')) (& $posix (Join-Path $dir 'manifest.json')) 2>&1 | Out-Host
if ($LASTEXITCODE -ne 0) { throw 'the manifest signature does not verify' }
Write-Host 'manifest signature verified against the published key fingerprint'

# 2. The checksum it names for this platform.
$manifest = Get-Content (Join-Path $dir 'manifest.json') -Raw | ConvertFrom-Json
$want = $manifest.platforms.'win32-x64'.checksum
if (-not $want) { throw 'the manifest has no win32-x64 checksum' }
Write-Host "manifest checksum for win32-x64: $want"

# 3. The program, checked before anything runs.
$bin = Join-Path $env:USERPROFILE '.local\bin'
New-Item -ItemType Directory -Force -Path $bin | Out-Null
$exe = Join-Path $bin 'claude.exe'
$download = Join-Path $dir 'claude.exe'
Invoke-WebRequest -Uri "$repo/$Version/win32-x64/claude.exe" -OutFile $download
$hash = (Get-FileHash $download -Algorithm SHA256).Hash.ToLower()
Write-Host "sha256 of the downloaded program: $hash"
if ($hash -ne $want.ToLower()) { throw "the downloaded program's SHA-256 does not match the signed manifest" }
Write-Host 'checksum matches the signed manifest'
Copy-Item $download $exe -Force
Write-Host "installed: $exe"
$said = & $exe --version 2>&1
Write-Host "claude --version: $said"
"FREEDUET_REAL_CLAUDE_BIN=$exe" | Add-Content -Path $env:GITHUB_ENV -Encoding utf8
