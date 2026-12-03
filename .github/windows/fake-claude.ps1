# D294: a stand-in for claude.exe, for the launcher's end-to-end job. No login exists in CI and none is ever made.
#
# agent-freeduet starts the CLI by the path in CLAUDE_BIN and cannot run a script by its path on Windows, so the
# stand-in is a small program: `bun build --compile` makes claude.exe from a few lines that start the fake the agent-freeduet
# tests already use (openbot/agent-freeduet/tests/fake_claude.py: it plays plans.json, starts the real MCP bridge,
# and records the arguments and the environment names it was started with) with the same arguments and standard
# input. Where Python and the fake are is read from a file beside the program, because the CLI's environment is an
# allowlist and carries neither.
#
#   fake-claude.ps1 -Bun <bun.exe> -Python <python.exe> -OutDir <empty folder> -Reply 'text'
param(
  [Parameter(Mandatory)][string]$Bun,
  [Parameter(Mandatory)][string]$Python,
  [Parameter(Mandatory)][string]$OutDir,
  [string]$Reply = 'Hello from the fake engine.'
)
$ErrorActionPreference = 'Stop'
# Windows PowerShell 5.1 writes a byte order mark with -Encoding utf8, which Python's json and Bun's JSON.parse do not accept.
$noBom = New-Object System.Text.UTF8Encoding($false)
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$records = Join-Path $OutDir 'records'
New-Item -ItemType Directory -Force -Path $records | Out-Null
$source = Join-Path $OutDir 'fake-claude.ts'
@'
import { dirname, join } from "node:path";
const here = dirname(process.execPath);
const config = JSON.parse(await Bun.file(join(here, "claude.config.json")).text());
const child = Bun.spawn([config.python, config.script, ...process.argv.slice(2)], {
  stdin: "inherit",
  stdout: "inherit",
  stderr: "inherit",
  env: { ...process.env, FAKE_CLAUDE_DIR: config.records, PYTHONUTF8: "1" },
});
process.exit(await child.exited);
'@ | ForEach-Object { [System.IO.File]::WriteAllText($source, $_, $noBom) }
$config = @{
  python  = $Python
  script  = (Join-Path $repo 'openbot\agent-freeduet\tests\fake_claude.py')
  records = $records
} | ConvertTo-Json
[System.IO.File]::WriteAllText((Join-Path $OutDir 'claude.config.json'), $config, $noBom)
# One plan per run; the report guard's follow-up has its own file and answers "no report" without one.
$plans = ConvertTo-Json -Depth 5 -InputObject @(, @(@{ text = $Reply }))
[System.IO.File]::WriteAllText((Join-Path $records 'plans.json'), $plans, $noBom)
$exe = Join-Path $OutDir 'claude.exe'
& $Bun build --compile $source --outfile $exe
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $exe)) { Write-Host '::error::bun build --compile did not make claude.exe'; exit 1 }
Write-Host "fake claude: $exe"
Add-Content -Path $env:GITHUB_ENV -Value "FAKE_CLAUDE_EXE=$exe" -Encoding ascii
Add-Content -Path $env:GITHUB_ENV -Value "FAKE_CLAUDE_RECORDS=$records" -Encoding ascii
