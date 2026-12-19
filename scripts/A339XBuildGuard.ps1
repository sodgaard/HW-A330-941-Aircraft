function Test-SimulatorRunning {
    return [bool](Get-Process -Name 'FlightSimulator', 'FlightSimulator2024' -ErrorAction SilentlyContinue)
}

function Assert-SimulatorIdle {
    if (Test-SimulatorRunning) {
        throw [OperationCanceledException]::new('MSFS is running. The update will retry after it closes.')
    }
}

function Invoke-A339XBuildCommand([string]$File, [string[]]$Arguments) {
    Assert-SimulatorIdle
    $startInfo = [Diagnostics.ProcessStartInfo]::new($File)
    $startInfo.UseShellExecute = $false
    $startInfo.CreateNoWindow = $true
    $startInfo.RedirectStandardOutput = $true
    $startInfo.RedirectStandardError = $true
    foreach ($argument in $Arguments) { $startInfo.ArgumentList.Add($argument) }

    $process = [Diagnostics.Process]::Start($startInfo)
    try {
        $stdout = $process.StandardOutput.ReadToEndAsync()
        $stderr = $process.StandardError.ReadToEndAsync()
        while (-not $process.WaitForExit(500)) {
            Assert-SimulatorIdle
        }
        Assert-SimulatorIdle
        return $process.ExitCode
    } finally {
        try {
            if (-not $process.HasExited) {
                try { $process.Kill($true) }
                catch [InvalidOperationException] { if (-not $process.HasExited) { throw } }
            }
            if ($process.WaitForExit(5000)) {
                if ($stdout) { Write-Host $stdout.GetAwaiter().GetResult().TrimEnd() }
                if ($stderr) { Write-Host $stderr.GetAwaiter().GetResult().TrimEnd() }
            }
        } finally { $process.Dispose() }
    }
}
