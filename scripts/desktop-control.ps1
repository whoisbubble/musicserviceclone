param(
    [Parameter(Mandatory = $true)][ValidateSet('Start', 'Stop')][string]$Action,
    [switch]$NoBrowser,
    [switch]$Quiet
)
$ErrorActionPreference = 'Stop'
$projectPath = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$runtimePath = Join-Path $projectPath 'data\desktop'
$statePath = Join-Path $runtimePath 'processes.json'
$nextScript = Join-Path $projectPath 'node_modules\next\dist\bin\next'
$workerScript = Join-Path $projectPath 'scripts\sync-playlists.ts'
# Preserve the browser origin (collection, saved player and archive jobs).
$siteUrl = 'http://localhost:3001'
$mutex = New-Object System.Threading.Mutex($false, 'Local\BostonCrewDesktopControl3001')
$hasLock = $false

function Show-Notice([string]$message, [bool]$failed = $false) {
    if ($Quiet) { Write-Output $message; return }
    Add-Type -AssemblyName PresentationFramework
    $icon = if ($failed) { 'Error' } else { 'Information' }
    [void][System.Windows.MessageBox]::Show($message, 'Boston Crew', 'OK', $icon)
}

function Get-OwnedProcess($entry, [string]$scriptPath) {
    if ($null -eq $entry) { return $null }
    $process = Get-Process -Id ([int]$entry.id) -ErrorAction SilentlyContinue
    if ($null -eq $process -or $process.ProcessName -ne 'node') { return $null }
    # A PID may have been reused. Require both the exact timestamp and project script.
    if ($process.StartTime.ToUniversalTime().ToString('o') -ne $entry.started) { return $null }
    $details = Get-CimInstance Win32_Process -Filter "ProcessId = $($process.Id)"
    if ($null -eq $details) { return $null }
    if (-not $details.CommandLine -or -not $details.CommandLine.Contains('"' + $scriptPath + '"')) {
        throw "Не удалось подтвердить, что процесс $($process.Id) принадлежит этой папке Boston Crew."
    }
    return $process
}

function Stop-OwnedProcess($entry, [string]$scriptPath) {
    $process = Get-OwnedProcess $entry $scriptPath
    if ($null -eq $process) { return }
    # Each launch targets Node directly. No npm, shell or tsx CLI process to orphan.
    if (-not $process.HasExited) { $process.Kill() }
    if (-not $process.WaitForExit(5000)) { throw "Процесс $($process.Id) не завершился." }
}

function Save-DesktopState {
    $temporary = "$statePath.tmp"
    $state | ConvertTo-Json | Set-Content -LiteralPath $temporary -Encoding UTF8
    if (Test-Path -LiteralPath $statePath) {
        # Windows PowerShell 5.1 can coerce a null string argument to an empty path.
        [IO.File]::Replace($temporary, $statePath, "$statePath.previous")
    } else {
        [IO.File]::Move($temporary, $statePath)
    }
}

function Start-NodeTask([string]$key, [string[]]$taskArguments) {
    $options = @{
        FilePath = (Get-Command node.exe -ErrorAction Stop).Source
        ArgumentList = $taskArguments
        WorkingDirectory = $projectPath
        WindowStyle = 'Hidden'
        PassThru = $true
        RedirectStandardOutput = Join-Path $runtimePath "$key.log"
        RedirectStandardError = Join-Path $runtimePath "$key-error.log"
    }
    $process = Start-Process @options
    try {
        $state[$key] = @{ id = $process.Id; started = $process.StartTime.ToUniversalTime().ToString('o') }
        Save-DesktopState
    } catch {
        if (-not $process.HasExited) { $process.Kill() }
        throw
    }
}

try {
    try { $hasLock = $mutex.WaitOne(0) } catch [System.Threading.AbandonedMutexException] { $hasLock = $true }
    if (-not $hasLock) { Show-Notice 'Запуск или остановка уже выполняется. Подождите несколько секунд.'; exit 0 }
    [void](New-Item -ItemType Directory -Path $runtimePath -Force)
    $state = @{ site = $null; worker = $null }
    if (Test-Path -LiteralPath $statePath) {
        $saved = Get-Content -LiteralPath $statePath -Raw | ConvertFrom-Json
        $state.site = $saved.site
        $state.worker = $saved.worker
    }
    if ($Action -eq 'Stop') {
        Stop-OwnedProcess $state.worker $workerScript
        Stop-OwnedProcess $state.site $nextScript
        if (Test-Path -LiteralPath $statePath) { Remove-Item -LiteralPath $statePath }
        Show-Notice 'Сайт и фоновое обновление плейлистов остановлены.'
        exit 0
    }
    if (-not (Test-Path -LiteralPath $nextScript) -or -not (Test-Path -LiteralPath (Join-Path $projectPath 'node_modules\tsx\package.json'))) {
        throw 'Зависимости не найдены. Выполните npm ci в папке проекта.'
    }
    if (-not (Test-Path -LiteralPath (Join-Path $projectPath '.next\BUILD_ID'))) {
        throw 'Готовая сборка не найдена. Сначала выполните npm run build в папке проекта.'
    }
    $startedHere = $false
    if ($null -eq (Get-OwnedProcess $state.site $nextScript)) {
        $listener = @(Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction SilentlyContinue)
        if ($listener.Count -gt 0) { throw 'Порт 3001 занят. Остановите предыдущую копию сайта и повторите запуск.' }
        Start-NodeTask 'site' @(('"' + $nextScript + '"'), 'start', '--hostname', '127.0.0.1', '--port', '3001')
        $startedHere = $true
    }
    $ready = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        if ($null -eq (Get-OwnedProcess $state.site $nextScript)) { break }
        try {
            $response = Invoke-WebRequest -Uri 'http://127.0.0.1:3001/tracks' -UseBasicParsing -TimeoutSec 2
            if ($response.StatusCode -eq 200) { $ready = $true; break }
        } catch {}
        Start-Sleep -Milliseconds 500
    }
    if (-not $ready) {
        if ($startedHere) { Stop-OwnedProcess $state.site $nextScript }
        throw "Сайт не ответил. Подробности в $runtimePath\site-error.log"
    }
    if ($null -eq (Get-OwnedProcess $state.worker $workerScript)) {
        Start-NodeTask 'worker' @('--import', 'tsx', ('"' + $workerScript + '"'), '--watch')
        Start-Sleep -Milliseconds 800
        if ($null -eq (Get-OwnedProcess $state.worker $workerScript)) {
            throw "Сайт работает, но фоновое обновление не запустилось. Подробности в $runtimePath\worker-error.log"
        }
    }
    if (-not $NoBrowser) { Start-Process $siteUrl }
    Write-Output 'Boston Crew is ready.'
} catch {
    Show-Notice $_.Exception.Message $true
    exit 1
} finally {
    if ($hasLock) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
