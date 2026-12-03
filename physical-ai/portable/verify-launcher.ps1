param(
    [Parameter(Mandatory=$true)][string]$Package,
    [Parameter(Mandatory=$true)][string]$Output
)
$ErrorActionPreference = 'Stop'
$Package = (Resolve-Path -LiteralPath $Package).Path
$Output = [IO.Path]::GetFullPath($Output)
New-Item -ItemType Directory -Force -Path $Output | Out-Null
$isolated = Join-Path ([IO.Path]::GetTempPath()) ('lecture-launcher-' + [Guid]::NewGuid().ToString('N'))
try {
    Copy-Item -LiteralPath $Package -Destination $isolated -Recurse
    $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
    $listener.Start()
    $port = $listener.LocalEndpoint.Port
    $listener.Stop()
    @{port=$port} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $isolated 'data\settings.json') -Encoding utf8
    $verifyExe = Join-Path $isolated 'LauncherVerification.exe'
    & (Join-Path $PSScriptRoot 'compile-launcher.ps1') -Output $verifyExe -Verification
    $process = Start-Process -FilePath $verifyExe -ArgumentList ('"' + $Output + '"') -WorkingDirectory $isolated -Wait -PassThru
    if ($process.ExitCode -ne 0) { throw "Native WPF launcher verification failed ($($process.ExitCode))" }
    Get-Content -LiteralPath (Join-Path $Output 'launcher-verification.txt')
} finally {
    if (Test-Path -LiteralPath $isolated) { Remove-Item -LiteralPath $isolated -Force -Recurse }
}
