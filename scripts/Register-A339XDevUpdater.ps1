[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Configuration,
    [ValidateRange(1, 24)][int]$Hours = 1
)

$ErrorActionPreference = 'Stop'
$configurationPath = (Resolve-Path -LiteralPath $Configuration).Path
$config = Get-Content -Raw -LiteralPath $configurationPath | ConvertFrom-Json
$updater = Join-Path $PSScriptRoot 'Update-A339XDevPackages.ps1'
$shell = if ($config.powerShell) { $config.powerShell } else { Join-Path $PSHOME 'pwsh.exe' }
if (-not (Test-Path -LiteralPath $shell)) { $shell = Join-Path $PSHOME 'powershell.exe' }
$arguments = '-NoLogo -NoProfile -NonInteractive -WindowStyle Hidden -File "{0}" -Configuration "{1}"' -f $updater, $configurationPath
$task = 'Headwind A339X Development Packages'
$identity = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$action = New-ScheduledTaskAction -Execute $shell -Argument $arguments -WorkingDirectory $PSScriptRoot
$principal = New-ScheduledTaskPrincipal -UserId $identity -LogonType Interactive -RunLevel Limited
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddHours($Hours) -RepetitionInterval (New-TimeSpan -Hours $Hours)
$settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 3)
Register-ScheduledTask -TaskName $task -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Force `
    -Description 'Refreshes the separately installed A339X development aircraft when their local branch sources change.'
