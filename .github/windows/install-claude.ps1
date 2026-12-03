# D293: the Claude Code native build for Windows, from Anthropic's own installer, pinned to a version, no login.
# Then the manifest of that version is fetched and the installed program's SHA-256 is compared with the manifest's
# entry for win32-x64; the manifest's signature is checked with Git's gpg against the release key's published
# fingerprint when gpg is there. Nothing here reads or writes a credential. Sets FREEDUET_REAL_CLAUDE_BIN for the
# next steps of the job (through GITHUB_ENV).
param([string]$Version)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$installer = Invoke-RestMethod -Uri 'https://claude.ai/install.ps1'
& ([scriptblock]::Create($installer)) $Version
$exe = Join-Path $env:USERPROFILE '.local\bin\claude.exe'
if (-not (Test-Path $exe)) { throw "claude.exe is not at $exe" }
Write-Host "installed: $exe"
$said = & $exe --version 2>&1
Write-Host "claude --version: $said"
$hash = (Get-FileHash $exe -Algorithm SHA256).Hash.ToLower()
Write-Host "sha256 of the installed program: $hash"
$repo = 'https://downloads.claude.ai/claude-code-releases'
$dir = Join-Path $env:RUNNER_TEMP 'claude-manifest'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
Invoke-WebRequest -Uri "$repo/$Version/manifest.json" -OutFile (Join-Path $dir 'manifest.json')
$manifest = Get-Content (Join-Path $dir 'manifest.json') -Raw | ConvertFrom-Json
$want = $manifest.platforms.'win32-x64'.checksum
Write-Host "manifest checksum for win32-x64: $want"
if ($want -and $want.ToLower() -ne $hash) {
  # The installer may keep the program in versions\<n> and link to it: compare the versioned file too.
  $versioned = Get-ChildItem (Join-Path $env:USERPROFILE '.local\share\claude\versions') -Recurse -File -ErrorAction SilentlyContinue | Where-Object { (Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLower() -eq $want.ToLower() }
  if (-not $versioned) { throw "the installed program's SHA-256 does not match the manifest" }
}
Write-Host 'checksum matches the manifest'
$gpg = 'C:\Program Files\Git\usr\bin\gpg.exe'
if (Test-Path $gpg) {
  Invoke-WebRequest -Uri "$repo/$Version/manifest.json.sig" -OutFile (Join-Path $dir 'manifest.json.sig')
  Invoke-WebRequest -Uri 'https://downloads.claude.ai/keys/claude-code.asc' -OutFile (Join-Path $dir 'claude-code.asc')
  # Git's gpg is an MSYS program: it wants POSIX paths (D:\a\x -> /d/a/x).
  $posix = { param($p) ($p -replace '\\', '/') -replace '^([A-Za-z]):', { '/' + $_.Groups[1].Value.ToLower() } }
  $home_ = Join-Path $dir 'gnupg'
  New-Item -ItemType Directory -Force -Path $home_ | Out-Null
  $env:GNUPGHOME = & $posix $home_
  & $gpg --batch --import (& $posix (Join-Path $dir 'claude-code.asc')) 2>&1 | Out-Host
  $out = & $gpg --batch --with-colons --fingerprint security@anthropic.com 2>&1 | Out-String
  if ($out -notmatch '31DDDE24DDFAB679F42D7BD2BAA929FF1A7ECACE') { throw 'the release key has not the published fingerprint' }
  & $gpg --batch --verify (& $posix (Join-Path $dir 'manifest.json.sig')) (& $posix (Join-Path $dir 'manifest.json')) 2>&1 | Out-Host
  if ($LASTEXITCODE -ne 0) { throw 'the manifest signature does not verify' }
  Write-Host 'manifest signature verified against the published key fingerprint'
} else {
  Write-Host 'gpg is not on this runner: the manifest signature was not checked'
}
"FREEDUET_REAL_CLAUDE_BIN=$exe" | Add-Content -Path $env:GITHUB_ENV -Encoding utf8
