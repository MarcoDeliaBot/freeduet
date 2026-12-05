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
import { writeFileSync, existsSync } from "node:fs";
const here = dirname(process.execPath);
const argv = process.argv.slice(2);
if (argv.includes("--version")) { console.log("version: fake-llama-server"); process.exit(0); }
// A file named crash.txt next to the program makes it die at once, as the real one did at model load on a hosted runner.
if (existsSync(join(here, "crash.txt"))) { process.exit(3); }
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
    // Bad servers, for the download checks: a redirect to plain http elsewhere, a 206 that starts at the wrong byte.
    if (url.pathname === "/redirect-http") return new Response(null, { status: 302, headers: { Location: "http://203.0.113.9/fake.gguf" } });
    if (url.pathname === "/redirect-ok") return new Response(null, { status: 302, headers: { Location: `http://127.0.0.1:${port}/fake.gguf` } });
    if (url.pathname.startsWith("/wrong-range/")) {
      const f = Bun.file(`${folder}/${url.pathname.slice("/wrong-range/".length)}`);
      if (!req.headers.get("range")) return new Response(f);
      return new Response(f.slice(0), { status: 206, headers: { "Content-Range": `bytes 0-${f.size - 1}/${f.size}` } });
    }
    // 416 once: answers 416 to a Range request, the whole file to a plain one. always416: 416 to everything.
    if (url.pathname === "/always416/fake.gguf") return new Response("no", { status: 416 });
    if (url.pathname.startsWith("/416-once/")) {
      const f = Bun.file(`${folder}/${url.pathname.slice("/416-once/".length)}`);
      if (req.headers.get("range")) return new Response("no", { status: 416 });
      return new Response(f);
    }
    // A body longer than the pinned size with no Content-Length (chunked): 5000 bytes more than the file.
    if (url.pathname.startsWith("/oversize/")) {
      const f = Bun.file(`${folder}/${url.pathname.slice("/oversize/".length)}`);
      const total = f.size + 5000; let sent = 0;
      return new Response(new ReadableStream({ pull(c) { if (sent >= total) { c.close(); return; } const n = Math.min(65536, total - sent); c.enqueue(new Uint8Array(n)); sent += n; } }));
    }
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
