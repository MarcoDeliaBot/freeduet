<#
.SYNOPSIS
  Makes the embeddable Python of agent-freeduet: the python.org embeddable package, its `._pth` file, and the
  hashed packages of requirements-windows.txt (D294, decision 4; docs/design/windows-native.md, section 15).

.DESCRIPTION
  The result is a folder with a python.exe that needs no installation, no administrator and no network at run
  time. Give that python.exe to freeduet.ps1 (-Python or the config file).

  - The zip is checked against a SHA-256 that YOU give (-Sha256): there is no default and no way to skip it.
  - The packages are fetched by a normal Python 3.12 (-HostPython, which has pip) with `--require-hashes
    --no-deps --only-binary :all:` into the embeddable folder's Lib\site-packages, so every file is one the lock
    names by hash.
  - The embeddable Python ignores PYTHONPATH when its `._pth` file is present, so the `._pth` names the folder of
    agent-freeduet (the `freeduet` package) and the site-packages folder. It is written for THIS place: run this
    script again if the repository moves.

.EXAMPLE
  .\prepare-python.ps1 -OutDir C:\fd\python -Sha256 <64 hex> -HostPython C:\Python312\python.exe
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$OutDir,
    [Parameter(Mandatory)][string]$Sha256,
    [Parameter(Mandatory)][string]$HostPython,
    [string]$Version = '3.12.10',
    [string]$Lock
)
$ErrorActionPreference = 'Stop'
$openbot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$agentRoot = Join-Path $openbot 'agent-freeduet'
if (-not $Lock) { $Lock = Join-Path $agentRoot 'requirements-windows.txt' }
if ($Sha256 -notmatch '^[0-9a-fA-F]{64}$') { throw '-Sha256 must be the 64 hex digits of the zip.' }
if ((Test-Path -LiteralPath $OutDir) -and @(Get-ChildItem -LiteralPath $OutDir -Force).Count -gt 0) { throw "'$OutDir' is not empty." }
$majorMinor = ($Version -split '\.')[0..1] -join ''
$url = "https://www.python.org/ftp/python/$Version/python-$Version-embed-amd64.zip"
$zip = Join-Path ([System.IO.Path]::GetTempPath()) ("python-embed-" + [guid]::NewGuid().ToString('N') + '.zip')
try {
    Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $zip
    $actual = (Get-FileHash -Algorithm SHA256 -LiteralPath $zip).Hash
    if ($actual -ne $Sha256.ToUpperInvariant()) { throw "The downloaded zip has SHA-256 $actual, not the $Sha256 that was asked for. Nothing was extracted." }
    New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
    Expand-Archive -LiteralPath $zip -DestinationPath $OutDir -Force
} finally {
    Remove-Item -LiteralPath $zip -Force -ErrorAction SilentlyContinue
}
$site = Join-Path $OutDir 'Lib\site-packages'
New-Item -ItemType Directory -Force -Path $site | Out-Null
$hostVersion = & $HostPython -c 'import sys; print("%d.%d" % sys.version_info[:2])'
if ($hostVersion -ne ($Version -split '\.')[0..1] -join '.') { throw "-HostPython is Python $hostVersion; the packages must be fetched by $((($Version -split '\.')[0..1]) -join '.') so their wheels match." }
& $HostPython -m pip install --require-hashes --no-deps --only-binary :all: --target $site --requirement $Lock --disable-pip-version-check
if ($LASTEXITCODE -ne 0) { throw 'pip could not install the hashed lock.' }
$pth = Join-Path $OutDir "python$majorMinor._pth"
if (-not (Test-Path -LiteralPath $pth)) { throw "The package has no $pth." }
[System.IO.File]::WriteAllText($pth, ((@("python$majorMinor.zip", '.', 'Lib\site-packages', $agentRoot, 'import site') -join "`r`n") + "`r`n"), (New-Object System.Text.UTF8Encoding($false)))
$exe = Join-Path $OutDir 'python.exe'
& $exe -c 'import sys, freeduet, fastapi, uvicorn, httpx, yaml, websockets, tzdata, ctypes; print("embeddable Python", sys.version.split()[0], "ready")'
if ($LASTEXITCODE -ne 0) { throw 'The embeddable Python cannot import the service and its packages.' }
Write-Host "Done: $exe"
