[CmdletBinding()]
param(
    [switch]$Rebuild,
    [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$AppUrl = "http://127.0.0.1/"
$ApiUrl = "http://127.0.0.1/api/content"
$DockerDesktopCandidates = @(
    (Join-Path $env:LOCALAPPDATA "Programs\DockerDesktop\Docker Desktop.exe"),
    "C:\Program Files\Docker\Docker\Docker Desktop.exe"
)

function Write-Step([string]$Message) {
    Write-Host ""
    Write-Host "  $Message" -ForegroundColor Cyan
}

function Test-DockerReady {
    try {
        & docker info *> $null
        return $LASTEXITCODE -eq 0
    } catch {
        return $false
    }
}

try {
    $Host.UI.RawUI.WindowTitle = "MetaX AgentScope - 一键启动"
    Set-Location $ProjectRoot

    Write-Host ""
    Write-Host "  ===========================================" -ForegroundColor DarkCyan
    Write-Host "        MetaX AgentScope" -ForegroundColor Cyan
    Write-Host "        Agent 实践社区 · 一键启动" -ForegroundColor DarkGray
    Write-Host "  ===========================================" -ForegroundColor DarkCyan
    Write-Step "检查 Docker..."

    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        throw "未找到 docker 命令，请先安装并启动 Docker Desktop。"
    }

    if (-not (Test-DockerReady)) {
        Write-Step "Docker Desktop 未运行，正在启动..."
        $dockerDesktop = $DockerDesktopCandidates |
            Where-Object { Test-Path -LiteralPath $_ } |
            Select-Object -First 1
        if (-not $dockerDesktop) {
            throw "未找到 Docker Desktop，请手动启动 Docker 后重试。"
        }
        Start-Process -FilePath $dockerDesktop
        $deadline = (Get-Date).AddSeconds(120)
        while ((Get-Date) -lt $deadline) {
            Start-Sleep -Seconds 2
            if (Test-DockerReady) { break }
            Write-Host "  等待 Docker 引擎启动..." -ForegroundColor DarkGray
        }
        if (-not (Test-DockerReady)) {
            throw "Docker Desktop 启动超时，请打开 Docker Desktop 后重试。"
        }
    }
    Write-Host "  [OK] Docker 已就绪" -ForegroundColor Green

    Write-Step "检查应用镜像..."
    $images = @(& docker images --format "{{.Repository}}" 2>$null)
    $needsBuild = -not ($images -contains "metax-agentscope-backend" -and
                         $images -contains "metax-agentscope-agentscope-web")
    $buildMode = $Rebuild -or $needsBuild

    if ($buildMode) {
        Write-Host "  首次启动或需要重新构建，正在构建镜像..." -ForegroundColor Yellow
        Write-Host "  首次构建需要下载依赖，可能需要几分钟。" -ForegroundColor DarkGray
        & docker compose up -d --build
    } else {
        Write-Host "  镜像已就绪，正在启动容器..." -ForegroundColor DarkGray
        & docker compose up -d
    }
    if ($LASTEXITCODE -ne 0) {
        throw "docker compose 启动失败。"
    }

    Write-Step "等待 AgentScope 和 API 就绪..."
    $ready = $false
    $deadline = (Get-Date).AddSeconds(120)
    while ((Get-Date) -lt $deadline) {
        try {
            $response = Invoke-WebRequest -Uri $ApiUrl -UseBasicParsing -TimeoutSec 3
            if ($response.StatusCode -eq 200) {
                $ready = $true
                break
            }
        } catch {
            # 容器启动期间继续等待
        }
        Start-Sleep -Seconds 2
        Write-Host "  正在等待后端和 Nginx..." -ForegroundColor DarkGray
    }

    if (-not $ready) {
        Write-Host ""
        & docker compose ps
        Write-Host ""
        & docker compose logs --tail=30 backend agentscope-web
        throw "服务启动超时，请查看上方日志。"
    }

    $webResponse = Invoke-WebRequest -Uri $AppUrl -UseBasicParsing -TimeoutSec 5
    if ($webResponse.StatusCode -ne 200) {
        throw "AgentScope 首页返回异常：$($webResponse.StatusCode)"
    }

    Write-Host ""
    Write-Host "  ===========================================" -ForegroundColor Green
    if (-not $NoBrowser) {
        Write-Host "        启动成功，正在打开浏览器..." -ForegroundColor Green
    } else {
        Write-Host "        启动成功" -ForegroundColor Green
    }
    Write-Host "  ===========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "  AgentScope : $AppUrl" -ForegroundColor White
    Write-Host "  API 地址   : http://127.0.0.1:8080/api" -ForegroundColor DarkGray
    Write-Host "  API 文档   : http://127.0.0.1:8080/swagger-ui.html" -ForegroundColor DarkGray
    Write-Host ""
    Write-Host "  管理员     : admin / Admin@123456" -ForegroundColor DarkGray
    Write-Host "  演示成员   : demo  / Demo@123456" -ForegroundColor DarkGray
    Write-Host ""

    if (-not $NoBrowser) {
        Start-Process $AppUrl
    }

    Start-Sleep -Seconds 5
    exit 0
} catch {
    Write-Host ""
    Write-Host "  [启动失败] $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
    Write-Host "  可手动排查：" -ForegroundColor Yellow
    Write-Host "    cd `"$ProjectRoot`"" -ForegroundColor DarkGray
    Write-Host "    docker compose ps" -ForegroundColor DarkGray
    Write-Host "    docker compose logs --tail=50 backend agentscope-web" -ForegroundColor DarkGray
    Write-Host ""
    Write-Host "  按任意键关闭窗口..." -ForegroundColor Yellow
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
    exit 1
}
