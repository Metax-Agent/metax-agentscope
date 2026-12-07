$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$Desktop = [Environment]::GetFolderPath("Desktop")
$Shell = New-Object -ComObject WScript.Shell

function New-AgentStoreShortcut {
    param(
        [string]$Name,
        [string]$BatchFile,
        [string]$IconFile,
        [string]$Description
    )

    $target = Join-Path $ProjectRoot $BatchFile
    $icon = Join-Path $ProjectRoot $IconFile
    if (-not (Test-Path -LiteralPath $target)) {
        throw "找不到启动文件：$target"
    }
    if (-not (Test-Path -LiteralPath $icon)) {
        throw "找不到图标文件：$icon"
    }

    $shortcutPath = Join-Path $Desktop "$Name.lnk"
    $shortcut = $Shell.CreateShortcut($shortcutPath)
    $shortcut.TargetPath = $target
    $shortcut.WorkingDirectory = $ProjectRoot
    $shortcut.IconLocation = "$icon,0"
    $shortcut.Description = $Description
    $shortcut.WindowStyle = 1
    $shortcut.Save()
    return $shortcutPath
}

try {
    $Host.UI.RawUI.WindowTitle = "MetaX AgentScope - 安装桌面按钮"
    Write-Host ""
    Write-Host "  正在为当前项目创建桌面快捷方式..." -ForegroundColor Cyan
    Write-Host "  项目路径：$ProjectRoot" -ForegroundColor DarkGray
    Write-Host ""

    $start = New-AgentStoreShortcut `
        -Name "MetaX AgentScope 一键启动" `
        -BatchFile "一键启动 MetaX AgentScope.bat" `
        -IconFile "assets\agenthub.ico" `
        -Description "启动 AgentHub 企业级 MetaX AgentScope 并打开浏览器"

    $stop = New-AgentStoreShortcut `
        -Name "MetaX AgentScope 一键停止" `
        -BatchFile "一键停止 MetaX AgentScope.bat" `
        -IconFile "assets\agenthub-stop.ico" `
        -Description "停止 AgentHub MetaX AgentScope 所有服务，保留数据"

    Write-Host "  [OK] 已创建：" -ForegroundColor Green
    Write-Host "       $start" -ForegroundColor White
    Write-Host "       $stop" -ForegroundColor White
    Write-Host ""
    Write-Host "  以后直接双击桌面上的这两个按钮即可。" -ForegroundColor DarkGray
    Write-Host ""
    Start-Sleep -Seconds 5
    exit 0
} catch {
    Write-Host ""
    Write-Host "  [失败] $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
    Write-Host "  按任意键关闭窗口..." -ForegroundColor Yellow
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
    exit 1
}
