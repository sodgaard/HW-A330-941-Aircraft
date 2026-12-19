[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Configuration,
    [string[]]$PreparedPackage,
    [switch]$Enable,
    [switch]$MigrateLegacy
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'A339XBuildGuard.ps1')
$config = Get-Content -Raw -LiteralPath $Configuration | ConvertFrom-Json
$work = [IO.Path]::GetFullPath($config.work)
$library = [IO.Path]::GetFullPath($config.library)
$community = (Resolve-Path -LiteralPath $config.community).Path
$node = $config.node

function Test-UnderDirectory([string]$child, [string]$parent) {
    return $child.StartsWith($parent.TrimEnd('\', '/') + [IO.Path]::DirectorySeparatorChar,
        [StringComparison]::OrdinalIgnoreCase)
}

function Get-BranchId($branch) {
    $result = & $node (Join-Path $PSScriptRoot 'package-a339x-dev.js') --id $branch
    if ($LASTEXITCODE -ne 0 -or $result -notmatch '^a339x-dev-[a-z0-9-]+$') {
        throw "Cannot identify the package for $branch."
    }
    return $result
}

function Get-SourceFingerprint($channel) {
    $sourcePaths = @('.', ':(exclude)scripts/A339XBuildGuard.ps1', ':(exclude)scripts/Build-A339XDevSnapshot.ps1',
        ':(exclude)scripts/Register-A339XDevUpdater.ps1', ':(exclude)scripts/Update-A339XDevPackages.ps1')
    $head = & git -C $channel.source rev-parse HEAD
    if ($LASTEXITCODE -ne 0) { throw "Cannot read the source revision for $($channel.branch)." }
    $diff = & git -C $channel.source diff --no-ext-diff --binary HEAD -- @sourcePaths
    if ($LASTEXITCODE -ne 0) { throw "Cannot read the source changes for $($channel.branch)." }
    $untracked = & git -C $channel.source -c core.quotepath=false ls-files --others --exclude-standard -- @sourcePaths
    if ($LASTEXITCODE -ne 0) { throw "Cannot list the new source files for $($channel.branch)." }
    $newFiles = foreach ($file in $untracked) {
        $fullPath = Join-Path $channel.source $file
        "$file $((Get-FileHash -LiteralPath $fullPath).Hash)"
    }
    $buildTools = Get-FileHash -LiteralPath @(
        (Join-Path $PSScriptRoot 'Build-A339XDevSnapshot.ps1'),
        (Join-Path $PSScriptRoot 'package-a339x-dev.js'),
        (Join-Path $PSScriptRoot 'build_a339x.js')
    ) | Select-Object -ExpandProperty Hash
    $signature = (@($head) + $diff + $newFiles + $buildTools) -join "`n"
    $sha256 = [Security.Cryptography.SHA256]::Create()
    try { return [BitConverter]::ToString($sha256.ComputeHash([Text.Encoding]::UTF8.GetBytes($signature))).Replace('-', '') }
    finally { $sha256.Dispose() }
}

function Publish-Package($package, $id) {
    Assert-SimulatorIdle
    $package = (Resolve-Path -LiteralPath $package).Path
    if (-not (Test-UnderDirectory $package $work) -or (Split-Path -Leaf $package) -cne $id) {
        throw "Package $package is outside its expected build directory."
    }
    $layout = (Get-Content -Raw -LiteralPath (Join-Path $package 'layout.json') | ConvertFrom-Json).content
    $manifest = Get-Content -Raw -LiteralPath (Join-Path $package 'manifest.json') | ConvertFrom-Json
    $metadata = Get-Content -Raw -LiteralPath (Join-Path $package "$id/a339x_build_info.json") | ConvertFrom-Json
    if ($metadata.package_id -cne $id -or $manifest.content_type -ne 'AIRCRAFT' -or
        -not $layout.path.Contains("html_ui/Pages/VCockpit/Instruments/$id/EFB/efb.js")) {
        throw "Package identity or cockpit files are invalid for $id."
    }
    foreach ($entry in $layout) {
        $file = [IO.Path]::GetFullPath((Join-Path $package $entry.path))
        if (-not (Test-UnderDirectory $file $package) -or (Get-Item -LiteralPath $file).Length -ne $entry.size) {
            throw "Package file failed verification: $($entry.path)"
        }
    }

    $destination = Join-Path $library $id
    $rollback = Join-Path $work "previous-$id"
    Assert-SimulatorIdle
    New-Item -ItemType Directory -Path $library -Force | Out-Null
    if (Test-Path -LiteralPath $destination) {
        $item = Get-Item -LiteralPath $destination -Force
        if ($item.Attributes.HasFlag([IO.FileAttributes]::ReparsePoint) -or
            -not (Test-Path -LiteralPath (Join-Path $destination "$id/a339x_build_info.json"))) {
            throw "Cannot replace an unmanaged folder at $destination."
        }
        if (Test-Path -LiteralPath $rollback) {
            $previous = Get-Item -LiteralPath $rollback -Force
            if ($previous.Attributes.HasFlag([IO.FileAttributes]::ReparsePoint) -or
                -not (Test-UnderDirectory $previous.FullName $work) -or
                -not (Test-Path -LiteralPath (Join-Path $rollback "$id/a339x_build_info.json"))) {
                throw "Cannot replace an unmanaged backup at $rollback."
            }
            Remove-Item -LiteralPath $rollback -Recurse -Force
        }
        Assert-SimulatorIdle
        [IO.Directory]::Move($destination, $rollback)
    }
    try {
        [IO.Directory]::Move($package, $destination)
    } catch {
        if (-not (Test-Path -LiteralPath $destination) -and (Test-Path -LiteralPath $rollback)) {
            [IO.Directory]::Move($rollback, $destination)
        }
        throw
    }
    Write-Output "Installed $($manifest.title) ($($manifest.package_version))."
}

function Add-CommunityLink($name, $target) {
    $link = Join-Path $community $name
    if (-not (Test-Path -LiteralPath (Join-Path $target 'manifest.json'))) {
        throw "Cannot link a package without a manifest at $target."
    }
    if (Test-Path -LiteralPath $link) {
        $existing = Get-Item -LiteralPath $link -Force
        if (-not $existing.Target -or ([string]$existing.Target).TrimEnd('\') -ine $target.TrimEnd('\')) {
            throw "Community already contains a different package at $link."
        }
    } else {
        New-Item -ItemType Junction -Path $link -Target $target | Out-Null
    }
}

if (Test-SimulatorRunning) {
    Write-Output 'MSFS is running. Package updates are deferred.'
    return
}
New-Item -ItemType Directory -Path $work -Force | Out-Null
$mutex = [Threading.Mutex]::new($false, 'Local\HeadwindA339XDevPackages')
$locked = $false
try {
    try { $locked = $mutex.WaitOne(0) } catch [Threading.AbandonedMutexException] { $locked = $true }
    if (-not $locked) { return }
    Start-Transcript -LiteralPath (Join-Path $work 'latest-update.log') | Out-Null
    try {
        if ($PreparedPackage) {
            foreach ($package in $PreparedPackage) {
                $id = Split-Path -Leaf $package
                if ($id -notin @($config.branches | ForEach-Object { Get-BranchId $_.branch })) {
                    throw "Unexpected development package $id."
                }
                Publish-Package $package $id
            }
        } else {
            $failed = @()
            foreach ($channel in $config.branches) {
                try {
                    Assert-SimulatorIdle
                    $id = Get-BranchId $channel.branch
                    $state = Join-Path $work "$id.source"
                    $fingerprint = Get-SourceFingerprint $channel
                    if ((Test-Path -LiteralPath $state) -and
                        (Test-Path -LiteralPath (Join-Path $library "$id/manifest.json")) -and
                        (Get-Content -Raw -LiteralPath $state).Trim() -ceq $fingerprint) { continue }
                    $built = & (Join-Path $PSScriptRoot 'Build-A339XDevSnapshot.ps1') -Source $channel.source `
                        -Branch $channel.branch -WorkRoot $work -FlyByWireSource $channel.flyByWire `
                        -TextureSource $channel.textureSource -Node $node
                    if ((Get-SourceFingerprint $channel) -cne $fingerprint) {
                        throw 'The source changed during the build. The next update will build it again.'
                    }
                    Publish-Package $built.Package $id
                    [IO.File]::WriteAllText($state, $fingerprint)
                    $snapshot = Get-Item -LiteralPath $built.Snapshot -Force
                    if ((Test-UnderDirectory $snapshot.FullName $work) -and
                        $snapshot.Name.StartsWith("$id-") -and
                        -not $snapshot.Attributes.HasFlag([IO.FileAttributes]::ReparsePoint)) {
                        Remove-Item -LiteralPath $snapshot.FullName -Recurse -Force
                    }
                } catch [OperationCanceledException] {
                    Write-Output $_.Exception.Message
                    return
                } catch {
                    $failed += $channel.branch
                    Write-Warning "$($channel.branch) update failed. $_"
                }
            }
            if ($failed.Count) { throw "Package updates failed for $($failed -join ', ')." }
        }

        if ($Enable) {
            foreach ($channel in $config.branches) {
                $id = Get-BranchId $channel.branch
                Add-CommunityLink $id (Join-Path $library $id)
            }
        }
        if ($MigrateLegacy) {
            if (-not $Enable) { throw 'Enable the development packages before switching the installer package link.' }
            $officialName = 'headwindsim-aircraft-a330-900'
            $official = (Resolve-Path -LiteralPath $config.official).Path
            $legacy = [IO.Path]::GetFullPath($config.legacy)
            $link = Join-Path $community $officialName
            $old = Get-Item -LiteralPath $link -Force -ErrorAction SilentlyContinue
            if ($old.LinkType -eq 'Junction' -and ([string]$old.Target).TrimEnd('\') -ieq $legacy.TrimEnd('\')) {
                $previousLink = Join-Path $work "original-community-link-$([guid]::NewGuid().ToString('N'))"
                [IO.Directory]::Move($old.FullName, $previousLink)
                try {
                    Add-CommunityLink $officialName $official
                } catch {
                    [IO.Directory]::Move($previousLink, $link)
                    throw
                }
            } else {
                Add-CommunityLink $officialName $official
            }
            if (Test-Path -LiteralPath $legacy) {
                $legacyItem = Get-Item -LiteralPath $legacy -Force
                $legacyInfo = Get-Content -Raw -LiteralPath (Join-Path $legacy 'a339x_build_info.json') | ConvertFrom-Json
                if ($legacyItem.Attributes.HasFlag([IO.FileAttributes]::ReparsePoint) -or
                    -not (Test-UnderDirectory $legacyItem.FullName (Split-Path -Parent $library)) -or
                    $legacy -ieq $official -or "refs/heads/$($config.legacyBranch)" -cne $legacyInfo.ref) {
                    throw "The legacy package at $legacy is different from the EFB development copy."
                }
                $archive = Join-Path $work "original-efb-package-$([guid]::NewGuid().ToString('N'))"
                [IO.Directory]::Move($legacyItem.FullName, $archive)
                Write-Output "Archived the previous EFB package at $archive."
            }
        }
    } finally { Stop-Transcript | Out-Null }
} finally {
    if ($locked) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
