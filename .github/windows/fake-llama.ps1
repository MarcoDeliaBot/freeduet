# D298: a stand-in for llama-server.exe, for the launcher's end-to-end job (the real one is measured in the job "brain").
# It answers `--version`, and otherwise listens on the --host and --port it is given, answers /health and /v1/models, and
# writes the arguments and the NAMES of its environment next to itself (args.txt, env.txt) for the test to read.
# Also writes SHA256SUMS.txt (what the launcher's llamaServerSha256 pin is the hash of) and a file server for the fake model.
param(
  [Parameter(Mandatory)][string]$Bun,
  [Parameter(Mandatory)][string]$OutDir
)
$ErrorActionPreference = 'Stop'
$noBom = New-Object System.Text.UTF8Encoding($false)
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$source = Join-Path $OutDir 'fake-llama.ts'
@'
import { dirname, join } from "node:path";
import { writeFileSync } from "node:fs";
const here = dirname(process.execPath);
const argv = process.argv.slice(2);
if (argv.includes("--version")) { console.log("version: fake-llama-server"); process.exit(0); }
writeFileSync(join(here, "args.txt"), argv.join("\n"));
writeFileSync(join(here, "env.txt"), Object.keys(process.env).sort().join("\n"));
const at = (name: string) => argv[argv.indexOf(name) + 1];
Bun.serve({
  hostname: at("--host"),
  port: Number(at("--port")),
  fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/health") return Response.json({ status: "ok" });
    if (url.pathname === "/v1/models") return Response.json({ data: [{ id: at("--alias") }] });
    return new Response("not found", { status: 404 });
  },
});
'@ | ForEach-Object { [System.IO.File]::WriteAllText($source, $_, $noBom) }
$exe = Join-Path $OutDir 'llama-server.exe'
& $Bun build --compile $source --outfile $exe
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $exe)) { Write-Host '::error::bun build --compile did not make llama-server.exe'; exit 1 }
$hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $exe).Hash.ToLower()
[System.IO.File]::WriteAllText((Join-Path $OutDir 'SHA256SUMS.txt'), "$hash  llama-server.exe`n", $noBom)
# A file server with Range support, for the fake model: bun file-server.ts <folder> <port> <log>
$server = Join-Path $OutDir 'file-server.ts'
@'
import { appendFileSync } from "node:fs";
const [folder, port, log] = process.argv.slice(2);
Bun.serve({
  hostname: "127.0.0.1",
  port: Number(port),
  async fetch(req) {
    const url = new URL(req.url);
    appendFileSync(log, `${req.method} ${url.pathname} range=${req.headers.get("range") ?? ""}\n`);
    const file = Bun.file(`${folder}/${url.pathname.slice(1)}`);
    if (!(await file.exists())) return new Response("no", { status: 404 });
    const range = /^bytes=(\d+)-$/.exec(req.headers.get("range") ?? "");
    if (!range) return new Response(file);
    const from = Number(range[1]);
    return new Response(file.slice(from), { status: 206, headers: { "Content-Range": `bytes ${from}-${file.size - 1}/${file.size}` } });
  },
});
'@ | ForEach-Object { [System.IO.File]::WriteAllText($server, $_, $noBom) }
Write-Host "fake llama-server: $exe"
