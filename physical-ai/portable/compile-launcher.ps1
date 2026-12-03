param(
    [Parameter(Mandatory=$true)][string]$Output,
    [switch]$Verification
)
$ErrorActionPreference = 'Stop'
$framework = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
$reference = Join-Path ([Environment]::GetEnvironmentVariable('ProgramFiles(x86)')) 'Reference Assemblies\Microsoft\Framework\.NETFramework\v4.8'
$compiler = Join-Path $framework 'csc.exe'
function Find-FrameworkAssembly([string]$Name) {
    foreach ($dir in @($reference, (Join-Path $framework 'WPF'), $framework)) {
        $file = Join-Path $dir $Name
        if (Test-Path -LiteralPath $file) { return $file }
    }
    throw "Required .NET Framework WPF assembly not found: $Name"
}
$refs = @('mscorlib.dll','System.dll','System.Core.dll','System.Xml.dll','System.Configuration.dll','WindowsBase.dll','PresentationCore.dll','PresentationFramework.dll','System.Xaml.dll','System.Web.Extensions.dll')
$compilerArgs = @('/noconfig','/nostdlib+','/nologo','/platform:x64','/optimize+',"/out:$Output")
$compilerArgs += @($refs | ForEach-Object { '/reference:' + (Find-FrameworkAssembly $_) })
foreach ($file in @('LauncherTheme.xaml','LauncherView.xaml','LauncherAccount.xaml')) {
    $compilerArgs += '/resource:' + (Join-Path $PSScriptRoot $file) + ',LectureStudio.' + $file
}
if ($Verification) {
    $compilerArgs += @('/target:exe','/main:LauncherVerification')
} else {
    $compilerArgs += @('/target:winexe','/main:Program')
}
$compilerArgs += (Join-Path $PSScriptRoot 'Launcher.cs')
if ($Verification) { $compilerArgs += (Join-Path $PSScriptRoot 'LauncherVerification.cs') }
& $compiler @compilerArgs
if ($LASTEXITCODE -ne 0) { throw "WPF launcher compilation failed ($LASTEXITCODE)" }
