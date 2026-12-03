# D292: copies the staged pgvector files (pgvector-build.ps1) into the runner's Postgres install, which is
# what `nmake install` does: vector.dll to lib, vector.control and the SQL files to share\extension.
$ErrorActionPreference = 'Continue'
if (-not $env:PGVECTOR_STAGE -or -not (Test-Path "$env:PGVECTOR_STAGE\lib\vector.dll")) { Write-Host '::error::no staged vector.dll'; exit 1 }
$pgroot = Split-Path -Parent $env:PGBIN_USED
Copy-Item "$env:PGVECTOR_STAGE\lib\vector.dll" (Join-Path $pgroot 'lib\') -Force
Copy-Item "$env:PGVECTOR_STAGE\share\extension\*" (Join-Path $pgroot 'share\extension\') -Force
Write-Host "installed into $pgroot"
