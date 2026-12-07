@echo off
chcp 65001 >nul
title MetaX AgentScope - Stop
cd /d "%~dp0"
echo.
echo   Stopping MetaX AgentScope containers...
echo.
docker compose down
if errorlevel 1 (
  echo.
  echo   Stop failed. Please run "docker compose ps" for details.
  pause
  exit /b 1
)
echo.
echo   MetaX AgentScope stopped. Data volumes are preserved.
echo   This window closes in 4 seconds.
timeout /t 4 /nobreak >nul
exit /b 0
