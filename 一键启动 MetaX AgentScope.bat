@echo off
chcp 65001 >nul
title MetaX AgentScope - One Click Start
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-agentscope.ps1" %*
if errorlevel 1 (
  echo.
  pause
)
exit /b %errorlevel%

