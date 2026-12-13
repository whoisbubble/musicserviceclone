# Run from the desired checkout after moving the project or cloning it on another PC.
$ErrorActionPreference = 'Stop'
$projectPath = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$controller = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot 'desktop-control.ps1')).Path
$desktopPath = [Environment]::GetFolderPath('Desktop')
$shell = New-Object -ComObject WScript.Shell
foreach ($mode in @('Start', 'Stop')) {
    $label = if ($mode -eq 'Start') { 'Запустить Boston Crew' } else { 'Остановить Boston Crew' }
    $icon = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot "desktop-assets\$mode.ico")).Path
    $shortcut = $shell.CreateShortcut((Join-Path $desktopPath "$label.lnk"))
    $shortcut.TargetPath = (Get-Command powershell.exe).Source
    $shortcut.Arguments = '-NoProfile -WindowStyle Hidden -File "' + $controller + '" -Action ' + $mode
    $shortcut.WorkingDirectory = $projectPath
    $shortcut.IconLocation = "$icon,0"
    $shortcut.WindowStyle = 7
    $shortcut.Description = $label
    $shortcut.Save()
    Write-Output "$label — $projectPath"
}
