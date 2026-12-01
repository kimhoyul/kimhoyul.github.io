# Optional, manually run by the academy administrator after reading 사용안내.txt.
# Never disables the firewall or opens Public/Any/Internet access.
# Run from an elevated PowerShell only if the academy has approved this LAN.
param([switch]$Remove)
$ErrorActionPreference = 'Stop'
$nodePath = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot 'runtime\node.exe')).Path
$settings = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'data\settings.json') -Raw | ConvertFrom-Json
if ($settings.port -lt 1024 -or $settings.port -gt 65535) { throw '포트 설정 오류' }
$sha = [Security.Cryptography.SHA256]::Create()
$suffix = [BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($nodePath))).Replace('-','').Substring(0,12)
$ruleName = "LectureStudioPortable-$suffix"
if ($Remove) { Remove-NetFirewallRule -Name $ruleName -ErrorAction SilentlyContinue; Write-Output '이 패키지의 전용 방화벽 규칙을 제거했습니다.'; return }
$private = Get-NetConnectionProfile | Where-Object NetworkCategory -eq 'Private'
if (!$private) { throw 'Private 학원망이 없습니다. 네트워크 관리자에게 문의하세요. 네트워크 분류를 자동 변경하지 않습니다.' }
if (Get-NetFirewallRule -Name $ruleName -ErrorAction SilentlyContinue) { throw '전용 규칙이 이미 있습니다. 설정 변경이 필요하면 먼저 -Remove로 전용 규칙만 제거하세요.' }
New-NetFirewallRule -Name $ruleName -DisplayName 'Lecture Studio Portable - academy LAN only' -Direction Inbound -Action Allow -Protocol TCP -LocalPort $settings.port -Program $nodePath -Profile Private -RemoteAddress LocalSubnet -EdgeTraversalPolicy Block | Out-Null
Write-Output 'Private 프로필·LocalSubnet·해당 Node 경로·해당 TCP 포트만 허용했습니다.'
