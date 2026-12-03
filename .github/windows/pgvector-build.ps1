# D292: builds pgvector for Windows from source, as the pgvector README says (Visual Studio C++ tools,
# `nmake /F Makefile.win`, PGROOT at the Postgres install), and stages the files in
# $RUNNER_TEMP\pgvector-windows (lib\vector.dll, share\extension\vector.control and the SQL files, a licence
# copy, BUILD.txt and SHA256SUMS.txt). The tag and the commit it must point at are pinned by the caller in
# PGVECTOR_TAG and PGVECTOR_COMMIT. Needs PGBIN_USED (start-postgres.ps1). Writes PGVECTOR_STAGE to GITHUB_ENV.
$ErrorActionPreference = 'Continue'
$src = Join-Path $env:RUNNER_TEMP 'pgvector-src'
git init $src
git -C $src fetch --depth 1 https://github.com/pgvector/pgvector.git "refs/tags/$env:PGVECTOR_TAG"
if ($LASTEXITCODE -ne 0) { exit 1 }
git -C $src checkout --detach FETCH_HEAD
$commit = (git -C $src rev-parse 'HEAD^{commit}').Trim()
Write-Host "tag $env:PGVECTOR_TAG is commit $commit"
if ($commit -ne $env:PGVECTOR_COMMIT) { Write-Host "::error::the tag moved: expected $env:PGVECTOR_COMMIT"; exit 1 }
$vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
$vs = & $vswhere -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
Write-Host "Visual Studio: $vs"
if (-not $vs) { Write-Host '::error::no Visual Studio with the C++ tools'; exit 1 }
$pgroot = Split-Path -Parent $env:PGBIN_USED
Write-Host "PGROOT: $pgroot; headers present: $(Test-Path (Join-Path $pgroot 'include\server\postgres.h'))"
$bat = Join-Path $env:RUNNER_TEMP 'build-pgvector.cmd'
@"
@echo on
call "$vs\VC\Auxiliary\Build\vcvars64.bat" || exit /b 1
set "PGROOT=$pgroot"
cd /d "$src" || exit /b 1
nmake /NOLOGO /F Makefile.win || exit /b 1
"@ | Set-Content -LiteralPath $bat -Encoding ascii
cmd /c $bat
if ($LASTEXITCODE -ne 0) { exit 1 }
$stage = Join-Path $env:RUNNER_TEMP 'pgvector-windows'
New-Item -ItemType Directory -Force -Path "$stage\lib", "$stage\share\extension" | Out-Null
Copy-Item (Join-Path $src 'vector.dll') "$stage\lib\"
Copy-Item (Join-Path $src 'vector.control') "$stage\share\extension\"
Copy-Item (Join-Path $src 'sql\vector--*.sql') "$stage\share\extension\"
Copy-Item (Join-Path $src 'LICENSE') "$stage\LICENSE-pgvector"
"pgvector $env:PGVECTOR_TAG, commit $env:PGVECTOR_COMMIT, built against PostgreSQL $env:PG_VERSION" | Set-Content "$stage\BUILD.txt" -Encoding utf8
Get-ChildItem $stage -Recurse -File | Where-Object { $_.Name -ne 'SHA256SUMS.txt' } | ForEach-Object {
  "$((Get-FileHash -Algorithm SHA256 $_.FullName).Hash.ToLower())  $($_.FullName.Substring($stage.Length + 1))"
} | Set-Content "$stage\SHA256SUMS.txt" -Encoding utf8
Get-Content "$stage\SHA256SUMS.txt" | Select-Object -First 6 | Write-Host
$env:PGVECTOR_STAGE = $stage
Add-Content -Path $env:GITHUB_ENV -Value "PGVECTOR_STAGE=$stage" -Encoding utf8
