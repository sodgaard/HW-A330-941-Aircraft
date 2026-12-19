[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Source,
    [Parameter(Mandatory)][string]$Branch,
    [Parameter(Mandatory)][string]$WorkRoot,
    [string]$FlyByWireSource,
    [string]$TextureSource,
    [string]$Node = 'node',
    [ValidateRange(1, 16)][int]$Jobs = 4
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'A339XBuildGuard.ps1')
Assert-SimulatorIdle
$Source = (Resolve-Path -LiteralPath $Source).Path
$WorkRoot = [IO.Path]::GetFullPath($WorkRoot)
$id = & $Node (Join-Path $PSScriptRoot 'package-a339x-dev.js') --id $Branch
if ($LASTEXITCODE -ne 0 -or $id -notmatch '^a339x-dev-[a-z0-9-]+$') {
    throw "Invalid package identity for $Branch."
}

$actualBranch = & git -C $Source branch --show-current
if ($LASTEXITCODE -ne 0 -or $actualBranch -cne $Branch) {
    throw "Expected $Branch in $Source. The checkout is on '$actualBranch'."
}
$commit = & git -C $Source rev-parse HEAD
if ($LASTEXITCODE -ne 0 -or $commit -notmatch '^[a-f0-9]{40}$') {
    throw "Cannot identify the source commit in $Source."
}
$gitlink = & git -C $Source ls-tree HEAD flybywire
if ($LASTEXITCODE -ne 0 -or $gitlink -notmatch '^160000 commit ([a-f0-9]{40})\s+flybywire$') {
    throw "Cannot identify the FlyByWire revision required by $Branch."
}
$requiredFbw = $Matches[1]
if (-not $FlyByWireSource) { $FlyByWireSource = Join-Path $Source 'flybywire' }
$FlyByWireSource = (Resolve-Path -LiteralPath $FlyByWireSource).Path
$actualFbw = & git -C $FlyByWireSource rev-parse HEAD
if ($LASTEXITCODE -ne 0 -or $actualFbw -cne $requiredFbw -or -not (Test-Path -LiteralPath (Join-Path $FlyByWireSource 'fbw-common'))) {
    throw "$Branch needs FlyByWire $requiredFbw. Check the submodule checkout at $FlyByWireSource."
}

& docker info --format '{{.ServerVersion}}' | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Docker Desktop is unavailable.' }

Assert-SimulatorIdle
$snapshot = Join-Path $WorkRoot "$id-$([guid]::NewGuid().ToString('N'))"
New-Item -ItemType Directory -Path $snapshot -Force | Out-Null
Write-Host "Building $Branch ($commit) in $snapshot"

function Copy-SourceTree($from, $to, [string[]]$excludeDirectories) {
    $copyArgs = @($from, $to, '/E', '/XJ', '/R:1', '/W:1', '/NFL', '/NDL', '/NJH', '/NJS', '/NP', '/XF', '.git')
    if ($excludeDirectories.Count) { $copyArgs += @('/XD') + $excludeDirectories }
    $copyResult = Invoke-A339XBuildCommand 'robocopy.exe' $copyArgs
    if ($copyResult -ge 8) { throw "Copy failed for $from (Robocopy $copyResult)." }
}

Copy-SourceTree $Source $snapshot @('.git', 'flybywire', 'node_modules', 'target', 'build', 'build-common', 'build-a339x', 'build-a333x', 'build-a339x-acj', 'build-su95x')
Copy-SourceTree $FlyByWireSource (Join-Path $snapshot 'flybywire') @('.git', 'node_modules', 'target')

$missingTextures = @('textures/cockpit', 'textures/fuselage') | Where-Object {
    -not (Test-Path -LiteralPath (Join-Path $snapshot $_) -PathType Container)
}
if ($missingTextures) {
    if (-not $TextureSource) { throw "Required texture sources are absent from $Branch." }
    $tree = & git -C $Source rev-parse HEAD:textures
    $fallbackTree = & git -C $TextureSource rev-parse HEAD:textures
    if ($LASTEXITCODE -ne 0 -or -not $tree -or $tree -cne $fallbackTree) {
        throw "The fallback texture source does not match $Branch."
    }
    & git -C $TextureSource diff --quiet HEAD -- textures
    if ($LASTEXITCODE -ne 0) { throw 'The fallback texture source has local edits.' }
    foreach ($directory in $missingTextures) {
        Copy-SourceTree (Join-Path $TextureSource $directory) (Join-Path $snapshot $directory) @()
    }
}

$soundFile = 'hdw-a339x/src/base/headwindsim-aircraft-a330-900/SimObjects/Airplanes/Headwind_A330neo/sound/A330_NEO_Sp.PC.pck'
$sound = Join-Path $snapshot $soundFile
if ((Get-Item -LiteralPath $sound).Length -lt 1024) {
    $pointer = Get-Content -Raw -LiteralPath $sound
    $other = Join-Path (Split-Path -Parent $FlyByWireSource) $soundFile
    if ($pointer -notmatch 'oid sha256:([a-f0-9]{64})' -or
        -not (Test-Path -LiteralPath $other -PathType Leaf) -or
        (Get-FileHash -LiteralPath $other -Algorithm SHA256).Hash -ine $Matches[1]) {
        throw "The A339X sound is a Git LFS pointer. Hydrate $soundFile before building $Branch."
    }
    Copy-Item -LiteralPath $other -Destination $sound -Force
}

# Apply the common packaging changes to a scratch copy. Both source checkouts can
# keep their own build customizations and either checkout can be dirty.
foreach ($file in @('package-a339x-dev.js', 'build_a339x.js')) {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file) -Destination (Join-Path $snapshot "scripts/$file")
}
$build = Join-Path $snapshot 'scripts/build_a339x.sh'
$shell = [IO.File]::ReadAllText($build).Replace("`r`n", "`n")
$igniter = 'time npx igniter -c a339x-igniter.config.mjs -r A339X "$@"'
if (-not $shell.Contains($igniter)) { throw "Cannot find the A339X build entry point in $Branch." }
if (-not $shell.Contains('--dev-package')) {
    $devBuild = @'
if [ "${1:-}" = "--dev-package" ]; then
  dev_branch="${2:?Give the branch name after --dev-package}"
  A339X_DEV_ID=$(node scripts/package-a339x-dev.js --id "$dev_branch")
  export A339X_DEV_ID
  shift 2
fi
'@
    $devFinish = @'
if [ -n "${dev_branch:-}" ]; then
  node scripts/package-a339x-dev.js "$dev_branch"
fi
'@
    $shell = $shell.Replace($igniter, "$devBuild`n$igniter`n$devFinish")
}
[IO.File]::WriteAllText($build, $shell)

$copy = Join-Path $snapshot 'scripts/copy_a339x.sh'
$copySource = [IO.File]::ReadAllText($copy).Replace("`r`n", "`n")
$patch = 'git apply --directory=build-common ./scripts/a339x-takeoff-page.patch'
if ($copySource.Contains($patch)) {
    $normalize = 'sed -i ''s/\r$//'' build-common/src/systems/instruments/src/EFB/Performance/Widgets/TakeoffWidget.tsx build-common/src/systems/instruments/src/EFB/Store/features/performance.ts build-common/src/systems/shared/src/performance/takeoff.ts'
    $copySource = $copySource.Replace($patch, "$normalize`n$patch")
}
[IO.File]::WriteAllText($copy, $copySource)

$backend = Join-Path $snapshot 'hdw-a339x/src/wasm/extra-backend-a339x'
$gauge = Join-Path $backend 'src/Gauge_Extra_Backend.cpp'
$gaugeSource = [IO.File]::ReadAllText($gauge)
if (-not $gaugeSource.Contains('A339X_CONFIG_SUBDIRECTORY')) {
    $original = '"./config/a339x/a330-941/aircraft_preset_procedures.xml"'
    if (-not $gaugeSource.Contains($original)) { throw "Cannot find the aircraft preset path in $Branch." }
    $gaugeSource = "#ifndef A339X_CONFIG_SUBDIRECTORY`n#define A339X_CONFIG_SUBDIRECTORY `"`"`n#endif`n" +
        $gaugeSource.Replace($original, '"./config/" A339X_CONFIG_SUBDIRECTORY "a339x/a330-941/aircraft_preset_procedures.xml"')
    [IO.File]::WriteAllText($gauge, $gaugeSource)
}
$cmake = Join-Path $backend 'CMakeLists.txt'
$cmakeSource = [IO.File]::ReadAllText($cmake)
if (-not $cmakeSource.Contains('A339X_CONFIG_SUBDIRECTORY')) {
    $marker = 'add_library(extra-backend-a339x OBJECT ${SOURCE_FILES} ${INCLUDE_FILES})'
    if (-not $cmakeSource.Contains($marker)) { throw "Cannot find the WASM build target in $Branch." }
    $define = @'
if(NOT "$ENV{A339X_DEV_ID}" STREQUAL "")
    target_compile_definitions(extra-backend-a339x PRIVATE A339X_CONFIG_SUBDIRECTORY="$ENV{A339X_DEV_ID}/")
endif()
'@
    [IO.File]::WriteAllText($cmake, $cmakeSource.Replace($marker, "$marker`n$define"))
}

$dockerScript = [IO.File]::ReadAllText((Join-Path $snapshot 'scripts/dev-env/run.sh'))
if ($dockerScript -notmatch 'IMAGE="([^"]+)"') { throw "Could not read the pinned build image for $Branch." }
$image = $Matches[1]
$driver = @'
set -e
pnpm install --frozen-lockfile --store-dir /a339x-pnpm
bash ./scripts/copy_a339x.sh
bash ./scripts/build_a339x.sh --dev-package "$A339X_BRANCH" --no-tty -j "$A339X_JOBS"
'@
[IO.File]::WriteAllText((Join-Path $snapshot 'build-package.sh'), $driver.Replace("`r`n", "`n"))
$dockerArgs = @(
    'create', '--mount', "type=bind,source=$snapshot,target=/external",
    '--mount', 'type=volume,source=a339x-dev-pnpm,target=/a339x-pnpm',
    '--workdir', '/external',
    '--env', "A339X_BRANCH=$Branch", '--env', "A339X_JOBS=$Jobs",
    '--env', "GITHUB_SHA=$commit", '--env', "GITHUB_REF=refs/heads/$Branch",
    '--env', "GITHUB_REF_NAME=$Branch", '--env', 'GITHUB_ACTOR=local-build',
    '--env', 'HDW_PRODUCTION_BUILD=1', '--env', 'GIT_CEILING_DIRECTORIES=/',
    $image, '/bin/bash', '/external/build-package.sh'
)
Assert-SimulatorIdle
$container = & docker @dockerArgs
if ($LASTEXITCODE -ne 0 -or $container -cnotmatch '^[a-f0-9]{64}$') {
    throw "Docker could not prepare $Branch. Build files are at $snapshot."
}
try {
    $result = Invoke-A339XBuildCommand 'docker.exe' @('start', '--attach', $container)
    if ($result -ne 0) { throw "Docker could not build $Branch. Build files are at $snapshot." }
} finally {
    & docker container rm --force $container | Out-Null
}

$package = Join-Path $snapshot "build-a339x/dev-packages/$id"
if (-not (Test-Path -LiteralPath (Join-Path $package 'layout.json'))) {
    throw "Docker completed without the development package for $Branch."
}
[pscustomobject]@{ Package = $package; Id = $id; Snapshot = $snapshot; Commit = $commit }
