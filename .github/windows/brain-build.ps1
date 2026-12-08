# D298 (phase 5a, docs/design/windows-native.md section 16): builds the "local brain"'s llama-server.exe for Windows
# x64 from source, CPU backend only, Release, in CI. Nothing is downloaded that is not pinned to a commit.
#
#   -Variant fork      PrismML's llama.cpp fork at FORK_SHA, with MSVC (cl.exe). The reference build.
#   -Variant mainline  (D312) mainline llama.cpp at MAINLINE_SHA, the same flags as `static` (one exe, no DLLs, AVX2), for LFM2.5.
#   -Variant openset   the same fork with openset-llm's own patches and kernels (OPENSET_SHA, applied by its own
#                      patches/apply.sh) plus our brain-windows-shim.patch, built with clang-cl. Best effort: those
#                      kernels were written for Linux, so this variant may fail, and then the job says why.
#
# CPU flags: GGML_NATIVE=OFF and GGML_CPU_ALL_VARIANTS=ON with GGML_BACKEND_DL=ON, so one set of files holds every x86-64
# kernel level (x64, sse4.2, sandybridge, haswell = AVX2, skylakex, icelake, sapphirerapids, alderlake, ...) as separate
# ggml-cpu-*.dll files, and the program picks the best one that the PC can run when it starts. So a PC with AVX2 runs
# and an AVX-512 PC is faster with the same files: there is no second binary to ship.
#
# Output folder (-OutDir): the program and its DLLs, the three licences, BUILD.txt (what was built from what) and
# SHA256SUMS.txt (one line per file), and next to it the zip with its own SHA-256 line.
param(
    [Parameter(Mandatory = $true)][ValidateSet('fork', 'md', 'static', 'mainline', 'openset')][string]$Variant,
    [Parameter(Mandatory = $true)][string]$OutDir
)
$ErrorActionPreference = 'Continue'
$work = Join-Path $env:RUNNER_TEMP "brain-$Variant"
New-Item -ItemType Directory -Force -Path $work | Out-Null

function Fail([string]$Text) { Write-Host "::error::$Text"; exit 1 }

function Get-Pinned {
    # Fetches one commit and refuses anything else: a moved branch or tag cannot change what is built.
    param([string]$Url, [string]$Sha, [string]$Path)
    git init -q $Path
    git -C $Path fetch -q --depth 1 $Url $Sha
    if ($LASTEXITCODE -ne 0) { Fail "could not fetch $Sha from $Url" }
    git -C $Path checkout -q --detach FETCH_HEAD
    $head = (git -C $Path rev-parse HEAD).Trim()
    if ($head -ne $Sha) { Fail "$Url gave $head, not the pinned $Sha" }
    Write-Host "pinned: $Url @ $head"
}

$fork = Join-Path $work 'llama.cpp'
# The source: the fork for every variant but `mainline`, which builds mainline llama.cpp (D312).
$srcUrl = $env:FORK_URL; $srcSha = $env:FORK_SHA
if ($Variant -eq 'mainline') { $srcUrl = $env:MAINLINE_URL; $srcSha = $env:MAINLINE_SHA }
Get-Pinned -Url $srcUrl -Sha $srcSha -Path $fork

$gitSh = Join-Path $env:ProgramFiles 'Git\bin\sh.exe'
$compiler = 'cl'
if ($Variant -eq 'openset') {
    $openset = Join-Path $work 'openset-llm'
    Get-Pinned -Url $env:OPENSET_URL -Sha $env:OPENSET_SHA -Path $openset
    # The pinned install.sh must still name the fork commit that we build: if openset moved its pin, this build is
    # not what its patches were written for.
    $named = Select-String -Path (Join-Path $openset 'install.sh') -Pattern '^FORK_SHA=(\w+)' | Select-Object -First 1
    if ($named.Matches[0].Groups[1].Value -ne $env:FORK_SHA) { Fail 'openset-llm install.sh names another fork commit than FORK_SHA' }
    & $gitSh (Join-Path $openset 'patches/apply.sh') ($fork -replace '\\', '/')
    if ($LASTEXITCODE -ne 0) { Fail 'openset-llm patches/apply.sh failed' }
    git -C $fork apply --whitespace=nowarn (Join-Path $env:GITHUB_WORKSPACE '.github/windows/brain-windows-shim.patch')
    if ($LASTEXITCODE -ne 0) { Fail 'brain-windows-shim.patch does not apply on the patched fork' }
    $compiler = 'clang-cl'
}

$vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
$vs = & $vswhere -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
if (-not $vs) { Fail 'no Visual Studio with the C++ tools' }
Write-Host "Visual Studio: $vs"

$cmakeArgs = @(
    '-S', ('"' + $fork + '"'), '-B', ('"' + (Join-Path $work 'build') + '"'), '-G', 'Ninja',
    '-DCMAKE_BUILD_TYPE=Release',
    '-DGGML_NATIVE=OFF', '-DGGML_OPENMP=OFF', '-DGGML_CCACHE=OFF',
    '-DLLAMA_BUILD_TESTS=OFF', '-DLLAMA_BUILD_EXAMPLES=OFF', '-DLLAMA_BUILD_TOOLS=ON', '-DLLAMA_BUILD_SERVER=ON',
    '-DLLAMA_BUILD_UI=OFF', '-DLLAMA_USE_PREBUILT_UI=OFF',                            # no web page: the launcher starts it with --no-webui, and the build downloads nothing
    '-DLLAMA_OPENSSL=OFF'                                 # the server only listens on loopback and never fetches a model itself
)
# fork: static C runtime in every DLL (/MT) and the kernel levels as DLLs. md: the shared C runtime (/MD), so the DLLs share one heap
# (the 0xC0000409 at model load of the first builds may be a free across DLLs with separate runtimes). static: one exe, no DLLs, one AVX2 CPU backend.
if ($Variant -eq 'static' -or $Variant -eq 'mainline') {
    $cmakeArgs += @('-DBUILD_SHARED_LIBS=OFF', '-DCMAKE_MSVC_RUNTIME_LIBRARY=MultiThreaded', '-DGGML_BACKEND_DL=OFF', '-DGGML_CPU_ALL_VARIANTS=OFF', '-DGGML_AVX2=ON', '-DGGML_FMA=ON', '-DGGML_F16C=ON', '-DGGML_BMI2=ON', '-DGGML_AVX512=OFF')
} else {
    $runtime = 'MultiThreaded'; if ($Variant -eq 'md') { $runtime = 'MultiThreadedDLL' }
    $cmakeArgs += @('-DBUILD_SHARED_LIBS=ON', "-DCMAKE_MSVC_RUNTIME_LIBRARY=$runtime", '-DGGML_BACKEND_DL=ON', '-DGGML_CPU_ALL_VARIANTS=ON')
}
if ($Variant -eq 'openset') { $cmakeArgs += @('-DCMAKE_C_COMPILER=clang-cl', '-DCMAKE_CXX_COMPILER=clang-cl') }
$bat = Join-Path $work 'build.cmd'
@"
@echo on
call "$vs\VC\Auxiliary\Build\vcvars64.bat" || exit /b 1
where $compiler
where cmake
where ninja
cmake $($cmakeArgs -join ' ') || exit /b 1
cmake --build "$(Join-Path $work 'build')" --target llama-server -- -k 0 || exit /b 1
"@ | Set-Content -LiteralPath $bat -Encoding ascii
$clock = [System.Diagnostics.Stopwatch]::StartNew()
cmd /c $bat 2>&1 | Tee-Object -FilePath (Join-Path $work 'build.log')
$code = $LASTEXITCODE
Write-Host "build finished in $([math]::Round($clock.Elapsed.TotalMinutes, 1)) minutes, exit $code"
if ($code -ne 0) {
    Write-Host '--- the first errors of the build log ---'
    Select-String -Path (Join-Path $work 'build.log') -Pattern 'error' -SimpleMatch | Select-Object -First 40 | ForEach-Object { Write-Host $_.Line }
    exit 1
}

$bin = Join-Path $work 'build\bin'
if (-not (Test-Path -LiteralPath (Join-Path $bin 'llama-server.exe'))) { Fail "no llama-server.exe in $bin" }
if (Test-Path -LiteralPath $OutDir) { Remove-Item -Recurse -Force -LiteralPath $OutDir }
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
Copy-Item -Path (Join-Path $bin '*.exe'), (Join-Path $bin '*.dll') -Destination $OutDir
# The licences that travel with the binary: the MIT licence of ggml and the fork, and (for the patched build) openset-llm's
# licence and notice. The model's licence is not here: the weights are not part of this artifact.
Copy-Item -LiteralPath (Join-Path $fork 'LICENSE') -Destination (Join-Path $OutDir 'LICENSE-llama.cpp-fork')
if ($Variant -eq 'openset') {
    Copy-Item -LiteralPath (Join-Path $openset 'LICENSE') -Destination (Join-Path $OutDir 'LICENSE-openset-llm')
    Copy-Item -LiteralPath (Join-Path $openset 'NOTICE') -Destination (Join-Path $OutDir 'NOTICE-openset-llm')
}
@(
    "variant: $Variant"
    "source: $srcUrl @ $srcSha"
    $(if ($Variant -eq 'openset') { "openset-llm: $env:OPENSET_URL @ $env:OPENSET_SHA, plus .github/windows/brain-windows-shim.patch of this repository" })
    "compiler: $compiler (Visual Studio at $vs)"
    'flags: Release, CPU only, GGML_NATIVE=OFF, GGML_CPU_ALL_VARIANTS=ON, GGML_BACKEND_DL=ON, static C runtime'
    "built: $((Get-Date).ToUniversalTime().ToString('s'))Z on $env:COMPUTERNAME"
) | Where-Object { $_ } | Set-Content -LiteralPath (Join-Path $OutDir 'BUILD.txt') -Encoding ascii
Get-ChildItem -LiteralPath $OutDir -File | Where-Object { $_.Name -ne 'SHA256SUMS.txt' } | Sort-Object Name | ForEach-Object {
    "$((Get-FileHash -Algorithm SHA256 -LiteralPath $_.FullName).Hash.ToLower())  $($_.Name)"
} | Set-Content -LiteralPath (Join-Path $OutDir 'SHA256SUMS.txt') -Encoding ascii
Get-Content (Join-Path $OutDir 'SHA256SUMS.txt') | Write-Host
$zip = "$OutDir.zip"
Compress-Archive -Path (Join-Path $OutDir '*') -DestinationPath $zip -Force
$zipHash = (Get-FileHash -Algorithm SHA256 -LiteralPath $zip).Hash.ToLower()
"$zipHash  $(Split-Path -Leaf $zip)" | Set-Content -LiteralPath "$zip.sha256" -Encoding ascii
Write-Host "zip: $zip ($([math]::Round((Get-Item $zip).Length / 1MB, 1)) MB) sha256 $zipHash"
Add-Content -Path $env:GITHUB_STEP_SUMMARY -Encoding utf8 -Value "### llama-server.exe, variant $Variant`n`n- source commit $srcSha ($srcUrl)`n- compiler $compiler, built in $([math]::Round($clock.Elapsed.TotalMinutes, 1)) min`n- zip SHA-256 ``$zipHash```n- llama-server.exe SHA-256 ``$((Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $OutDir 'llama-server.exe')).Hash.ToLower())``"
