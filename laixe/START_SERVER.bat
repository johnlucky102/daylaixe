@echo off
setlocal
cd /d "%~dp0"

set "LAIXE_PORT=5173"
set "LAIXE_AUTO_OPEN=1"
set "SELF=%~f0"

echo Checking Node.js...
where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js not found. Install Node 22 LTS or Node 20.19+.
  exit /b 1
)

if not exist "node_modules" (
  echo Installing dependencies with npm ci...
  call npm ci
  if errorlevel 1 (
    echo [ERROR] npm ci failed.
    exit /b 1
  )
)

if not exist "tools" mkdir "tools"
if not exist "tools\cloudflared.exe" (
  echo Downloading cloudflared.exe on first run...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; New-Item -ItemType Directory -Force -Path 'tools' | Out-Null; Invoke-WebRequest -Uri 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe' -OutFile 'tools\cloudflared.exe' -UseBasicParsing"
  if errorlevel 1 (
    echo [ERROR] Could not download cloudflared.exe.
    echo Check your internet connection and run this file again.
    exit /b 1
  )
  tools\cloudflared.exe --version >nul 2>&1
  if errorlevel 1 (
    del "tools\cloudflared.exe" >nul 2>&1
    echo [ERROR] Downloaded file is not a valid cloudflared binary.
    exit /b 1
  )
  echo cloudflared.exe downloaded successfully.
)

echo Starting local server and Cloudflare quick tunnel...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$lines = Get-Content -LiteralPath $env:SELF; $i = [Array]::IndexOf($lines, '#POWERSHELL_START'); if ($i -lt 0) { throw 'PowerShell marker not found' }; $script = ($lines[($i + 1)..($lines.Count - 1)] -join [Environment]::NewLine); Invoke-Expression $script"
exit /b %errorlevel%

#POWERSHELL_START
$ErrorActionPreference = 'Stop'

$port     = if ($env:LAIXE_PORT) { $env:LAIXE_PORT } else { '5173' }
$autoOpen = ($env:LAIXE_AUTO_OPEN -ne '0')
$root     = (Get-Location).Path

$cloudflared = Join-Path $root 'tools\cloudflared.exe'
$urlFile     = Join-Path $root 'TUNNEL_URL.txt'
$tunnelLog   = Join-Path $root 'tunnel.log'
$tunnelOut   = Join-Path $root 'tunnel.out.log'
$devOut      = Join-Path $root 'devserver.out.log'
$devErr      = Join-Path $root 'devserver.err.log'
$localUrl    = "http://127.0.0.1:$port"

Remove-Item -LiteralPath $urlFile, $tunnelLog, $tunnelOut, $devOut, $devErr -ErrorAction SilentlyContinue

$server = $null
$tunnel = $null

function Stop-ProcessTree {
    param($Proc)
    if ($Proc -and -not $Proc.HasExited) {
        & taskkill /PID $Proc.Id /T /F 2>$null | Out-Null
    }
}

try {
    Write-Host "Starting Vite dev server on $localUrl ..." -ForegroundColor Cyan
    $server = Start-Process -FilePath "cmd.exe" `
        -ArgumentList '/c', "npm run dev -- --host 127.0.0.1 --port $port --strictPort" `
        -PassThru -WindowStyle Minimized `
        -RedirectStandardOutput $devOut -RedirectStandardError $devErr

    $ready    = $false
    $deadline = (Get-Date).AddSeconds(90)
    while (-not $ready -and (Get-Date) -lt $deadline) {
        if ($server.HasExited) { throw "Dev server exited early. See $devErr" }
        & curl.exe -s -o NUL $localUrl 2>$null
        if ($LASTEXITCODE -eq 0) { $ready = $true; break }
        Start-Sleep -Milliseconds 700
    }
    if (-not $ready) { throw "Dev server did not become ready. See $devErr" }
    Write-Host "Local server is ready: $localUrl" -ForegroundColor Green

    Write-Host "Starting Cloudflare quick tunnel..." -ForegroundColor Cyan
    $tunnel = Start-Process -FilePath $cloudflared `
        -ArgumentList @('tunnel', '--url', $localUrl) `
        -PassThru -WindowStyle Hidden `
        -RedirectStandardError $tunnelLog -RedirectStandardOutput $tunnelOut

    $ticket   = $null
    $deadline = (Get-Date).AddSeconds(120)
    while (-not $ticket -and (Get-Date) -lt $deadline) {
        if ($tunnel.HasExited) { throw "cloudflared exited early. See $tunnelLog" }
        $text = ''
        foreach ($f in @($tunnelLog, $tunnelOut)) {
            if (Test-Path -LiteralPath $f) {
                $text += (Get-Content -LiteralPath $f -Raw -ErrorAction SilentlyContinue)
            }
        }
        $m = [regex]::Match($text, 'https://[a-z0-9-]+\.trycloudflare\.com')
        if ($m.Success) { $ticket = $m.Value }
        Start-Sleep -Milliseconds 500
    }
    if (-not $ticket) { throw "No trycloudflare.com URL found. See $tunnelLog" }

    Set-Content -LiteralPath $urlFile -Value $ticket -Encoding ASCII

    Write-Host ""
    Write-Host "============================================================" -ForegroundColor Yellow
    Write-Host " Local app     : $localUrl" -ForegroundColor Yellow
    Write-Host " Tunnel ticket : $ticket" -ForegroundColor Green
    Write-Host " Saved to      : $urlFile" -ForegroundColor Yellow
    Write-Host " Press Ctrl+C to stop both tunnel and server." -ForegroundColor Yellow
    Write-Host "============================================================" -ForegroundColor Yellow
    Write-Host ""

    if ($autoOpen) { Start-Process $ticket }

    while (-not $tunnel.HasExited) { Start-Sleep -Seconds 1 }
}
catch {
    Write-Host ""
    Write-Host "[ERROR] $($_.Exception.Message)" -ForegroundColor Red
    foreach ($f in @($devErr, $tunnelLog)) {
        if (Test-Path -LiteralPath $f) {
            Write-Host "--- Last lines of $f ---" -ForegroundColor DarkYellow
            Get-Content -LiteralPath $f -Tail 20 -ErrorAction SilentlyContinue
        }
    }
    exit 1
}
finally {
    Stop-ProcessTree $tunnel
    Stop-ProcessTree $server
    Write-Host "Stopped tunnel and local server." -ForegroundColor DarkGray
}
