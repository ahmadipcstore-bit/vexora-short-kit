# VEXORA render agent launcher: setup, then agent + Cloudflare quick tunnel.
$ErrorActionPreference = 'Continue'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$env:VX_KIT = Join-Path $Root 'vexora-short'
$VX = Join-Path $env:VX_KIT 'bin\vx.py'
function Step($t) { Write-Host "`n=== $t ===" -ForegroundColor Cyan }
function Refresh-Path { $env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User') }

Step '1/5 Python'
function Find-Py {
  foreach ($v in '312','313','311') { $c = "$env:LOCALAPPDATA\Programs\Python\Python$v\python.exe"; if (Test-Path $c) { return $c } }
  foreach ($v in '312','313','311') { $c = "$env:ProgramFiles\Python$v\python.exe"; if (Test-Path $c) { return $c } }
  $g = Get-Command python -ErrorAction SilentlyContinue
  if ($g -and $g.Source -notmatch 'WindowsApps') { return $g.Source }
  return $null
}
$PY = Find-Py
if (-not $PY) {
  winget install -e --id Python.Python.3.12 --scope user --accept-source-agreements --accept-package-agreements
  Refresh-Path; $PY = Find-Py
}
if (-not $PY) { Write-Host 'Python could not be installed. Install Python 3.12 from python.org and run again.' -ForegroundColor Red; exit 1 }
Write-Host "Python: $PY"

Step '2/5 ffmpeg'
if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
  winget install -e --id Gyan.FFmpeg --accept-source-agreements --accept-package-agreements
  Refresh-Path
}
if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
  $f = Get-ChildItem "$env:LOCALAPPDATA\Microsoft\WinGet" -Recurse -Filter ffmpeg.exe -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($f) { $env:Path = $f.DirectoryName + ';' + $env:Path }
}
if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) { Write-Host 'ffmpeg not found.' -ForegroundColor Red; exit 1 }
Write-Host "ffmpeg: $((Get-Command ffmpeg).Source)"

Step '3/5 Python packages + Chromium'
& $PY -m pip install --upgrade pip --quiet
& $PY -m pip install playwright numpy faster-whisper beautifulsoup4 trafilatura pypdf lxml pillow --quiet
& $PY -m playwright install chromium

Step '4/5 Strong graphics card'
$key = 'HKCU:\Software\Microsoft\DirectX\UserGpuPreferences'
New-Item -Path $key -Force | Out-Null
Get-ChildItem "$env:LOCALAPPDATA\ms-playwright" -Recurse -Include chrome.exe,chrome-headless-shell.exe -ErrorAction SilentlyContinue | ForEach-Object {
  New-ItemProperty -Path $key -Name $_.FullName -Value 'GpuPreference=2;' -PropertyType String -Force | Out-Null
  Write-Host "High performance GPU -> $($_.FullName)"
}
Get-CimInstance Win32_VideoController | ForEach-Object { Write-Host "GPU found: $($_.Name)" }
$env:VX_GPU = '1'
if (-not $env:VX_ANGLE) { $env:VX_ANGLE = 'd3d11' }


Step '5/5 Agent + tunnel'
$cf = Join-Path $Root 'cloudflared.exe'
if (-not (Test-Path $cf)) {
  Write-Host 'Downloading cloudflared...'
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  Invoke-WebRequest -UseBasicParsing 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe' -OutFile $cf
}
Get-Process cloudflared -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $cf } | Stop-Process -Force -ErrorAction SilentlyContinue
$agent = Start-Process -FilePath $PY -ArgumentList "`"$Root\agent.py`"" -WorkingDirectory $Root -PassThru -NoNewWindow
Start-Sleep -Seconds 2
$cflog = Join-Path $Root '.cloudflared.log'
Remove-Item $cflog -ErrorAction SilentlyContinue
$tun = Start-Process -FilePath $cf -ArgumentList "tunnel --no-autoupdate --url http://127.0.0.1:8765 --logfile `"$cflog`"" -PassThru -WindowStyle Hidden
$url = $null
for ($i = 0; $i -lt 60 -and -not $url; $i++) {
  Start-Sleep -Seconds 1
  if (Test-Path $cflog) { $m = Select-String -Path $cflog -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' | Select-Object -First 1; if ($m) { $url = $m.Matches[0].Value } }
}
if ($url) {
  Write-Host ''
  Write-Host '=====================================================' -ForegroundColor Green
  Write-Host "  Send this address to Hark:  $url" -ForegroundColor Green
  Write-Host '=====================================================' -ForegroundColor Green
  Set-Clipboard -Value $url -ErrorAction SilentlyContinue
  Write-Host '(Copied to clipboard.) Keep this window open while Hark renders. Close it to stop.'
} else { Write-Host 'Tunnel did not start. Check .cloudflared.log' -ForegroundColor Red }
try { Wait-Process -Id $agent.Id } finally {
  Stop-Process -Id $tun.Id -Force -ErrorAction SilentlyContinue
  Stop-Process -Id $agent.Id -Force -ErrorAction SilentlyContinue
}
