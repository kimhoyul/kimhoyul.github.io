# Verify connector visibility and centered diagrams in the portable editor before publishing v0.15.80.
# v0.15.80 rebuild: validate shifted M01 compiler phase and aligned lecture plan after splitting 2-7.
# v0.15.80 rebuild: preserve M01 second-page reset markers in session and backups; continuous narration.
# v0.15.80 connector regression and student synchronization and privacy regression verification: verify author narration and session-scoped sync status with Windows and Unix line endings.
# Rebuild v0.15.80 with the real browser visual-text scope bridge; retain all functional, security and UI release gates.
# Package the beginner-first M01 course; validate 115 active scenes separately from 107 STEP 06 fixed phases.
# Verify M01 page-one instructor-only content and recalculated timing with all previous regression tests.
param(
    [string]$OutputDirectory = (Join-Path $PSScriptRoot '..\..\dist'),
    [string]$RuntimeVersion = 'v26.14.0'
)
$ErrorActionPreference = 'Stop'
# Build v0.15.80: explicit WPF XAML references; STEP 06 metric labels share the no-split layout rule.
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$outputRoot = [IO.Path]::GetFullPath($OutputDirectory)
foreach ($asset in @('glass.js','glass.js.LEGAL.txt','studio-shell.js','studio.css','utilities.css','THIRD-PARTY-NOTICES.txt','m01-02-01-preview.png')) {
    if (!(Test-Path -LiteralPath (Join-Path $repoRoot "physical-ai\assets\$asset"))) { throw "UI 파일 누락: $asset. physical-ai/ui에서 npm ci 및 npm run build를 실행하세요." }
}
# Keep the package version aligned with the release workflow and BUILD.json.
$package = Join-Path $outputRoot 'Lecture-Studio-Portable-0.15.80-win-x64'
if (Test-Path -LiteralPath $package) { throw "출력 폴더가 이미 있습니다. 새 OutputDirectory를 지정하세요: $package" }
New-Item -ItemType Directory -Path $package -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $package 'app\server'),(Join-Path $package 'runtime'),(Join-Path $package 'data') -Force | Out-Null
foreach ($file in @('index.html','live-client.js')) {
    Copy-Item -LiteralPath (Join-Path $repoRoot "physical-ai\$file") -Destination (Join-Path $package "app\$file")
}
Copy-Item -LiteralPath (Join-Path $repoRoot 'physical-ai\assets') -Destination (Join-Path $package 'app\assets') -Recurse
foreach ($file in @('server.mjs','password.mjs','portable-support.mjs','portable.mjs','notes-sync.mjs')) {
    Copy-Item -LiteralPath (Join-Path $repoRoot "physical-ai\server\$file") -Destination (Join-Path $package "app\server\$file")
}
$cache = Join-Path $outputRoot 'runtime-cache'
New-Item -ItemType Directory -Path $cache -Force | Out-Null
$zipName = "node-$RuntimeVersion-win-x64.zip"
$runtimeZip = Join-Path $cache $zipName
Invoke-WebRequest -Uri "https://nodejs.org/dist/$RuntimeVersion/SHASUMS256.txt" -OutFile (Join-Path $cache 'SHASUMS256.txt')
if (!(Test-Path -LiteralPath $runtimeZip)) { Invoke-WebRequest -Uri "https://nodejs.org/dist/$RuntimeVersion/$zipName" -OutFile $runtimeZip }
$line = Get-Content -LiteralPath (Join-Path $cache 'SHASUMS256.txt') | Where-Object { $_ -match "  $([regex]::Escape($zipName))$" }
if (!$line) { throw '공식 체크섬에 런타임이 없습니다.' }
$expected = ($line -split '\s+')[0]
if ((Get-FileHash -LiteralPath $runtimeZip -Algorithm SHA256).Hash.ToLowerInvariant() -ne $expected) { throw 'Node 런타임 체크섬 불일치' }
$expanded = Join-Path $cache "node-$RuntimeVersion-win-x64"
if (!(Test-Path -LiteralPath $expanded)) { Expand-Archive -LiteralPath $runtimeZip -DestinationPath $cache }
Copy-Item -LiteralPath (Join-Path $expanded 'node.exe'),(Join-Path $expanded 'LICENSE') -Destination (Join-Path $package 'runtime')
& (Join-Path $PSScriptRoot 'compile-launcher.ps1') -Output (Join-Path $package 'Lecture Studio.exe')
# Compile the small native .NET Framework DPAPI console helper without invoking PowerShell at runtime.
$framework = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319'
$secretCompiler = Join-Path $framework 'csc.exe'
$secretOutput = Join-Path $package 'runtime\LectureStudio.Secret.exe'
$secretSource = Join-Path $PSScriptRoot 'ProtectToken.cs'
& $secretCompiler '/nologo' '/target:exe' '/platform:x64' '/optimize+' ("/reference:" + (Join-Path $framework 'System.Security.dll')) ("/out:" + $secretOutput) $secretSource
if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $secretOutput)) { throw 'Windows DPAPI helper compilation failed.' }
Copy-Item -LiteralPath (Join-Path $PSScriptRoot '사용안내.txt') -Destination $package
Copy-Item -LiteralPath (Join-Path $repoRoot 'physical-ai\COURSE-ROADMAP.md') -Destination (Join-Path $package '강의로드맵.md')
Copy-Item -LiteralPath (Join-Path $repoRoot 'physical-ai\M01-LECTURE-PLAN.md') -Destination (Join-Path $package 'M01_강의실습안.md')
Copy-Item -LiteralPath (Join-Path $repoRoot 'physical-ai\PORTABLE-VALIDATION.md') -Destination (Join-Path $package '검증기록.md')
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'firewall-private.ps1') -Destination $package
@{ port = 8787 } | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $package 'data\settings.json') -Encoding utf8
"이 폴더는 배포용 초기 설정입니다. v0.15.24부터 실제 사용자 데이터는 %LOCALAPPDATA%\LectureStudioPortable\data에 저장하며 새 버전은 같은 데이터를 사용합니다. 최초 이전 시 기존 data 원본은 보존하세요." | Set-Content -LiteralPath (Join-Path $package 'data\보존하세요.txt') -Encoding utf8
$source = (& git -C $repoRoot rev-parse HEAD).Trim()
@{ version = '0.15.80'; runtime = $RuntimeVersion; runtimeArchiveSHA256 = $expected; baseCommit = $source; builtAtUTC = [DateTime]::UtcNow.ToString('o') } | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $package 'BUILD.json') -Encoding utf8
$manifest = Get-ChildItem -LiteralPath $package -Recurse -File | ForEach-Object { "{0}  {1}" -f (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant(), $_.FullName.Substring($package.Length + 1).Replace('\','/') }
$manifest | Set-Content -LiteralPath (Join-Path $package 'SHA256SUMS.txt') -Encoding utf8
$archive = "$package.zip"
Compress-Archive -LiteralPath $package -DestinationPath $archive -CompressionLevel Optimal
Get-FileHash -LiteralPath $archive -Algorithm SHA256 | Format-List
Write-Output $archive
