# D292: run the server's migrations against $env:DATABASE_URL, from openbot/.
# -NoVector: the spike-only copy (the extension line removed, vector(1536) as text), for a Postgres with
# no pgvector. Without it: the migrations exactly as shipped (needs pgvector).
param([switch]$NoVector)
$ErrorActionPreference = 'Continue'
if (-not $NoVector) {
  bun server/scripts/migrate.ts
  exit $LASTEXITCODE
}
$copy = Join-Path $env:RUNNER_TEMP 'drizzle-no-vector'
Copy-Item -Recurse -Force -Path 'server\drizzle' -Destination $copy
$first = Join-Path $copy '0000_schema.sql'
$text = Get-Content -Raw -LiteralPath $first
$text = $text.Replace('CREATE EXTENSION IF NOT EXISTS vector;', '').Replace('vector(1536)', 'text')
Set-Content -LiteralPath $first -Value $text -NoNewline -Encoding utf8
# Written inside the checkout so Bun resolves `postgres` as the repository does; it is not committed.
$runner = 'server\scripts\.spike-migrate.ts'
$folder = $copy.Replace('\', '/')
@"
import postgres from "postgres";
import { runMigrations } from "./migrate";
const client = postgres(process.env.DATABASE_URL!, { max: 1, onnotice: () => {} });
await runMigrations(client, "$folder");
"@ | Set-Content -LiteralPath $runner -Encoding utf8
bun $runner
exit $LASTEXITCODE
