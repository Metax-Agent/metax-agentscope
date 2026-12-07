@echo off
chcp 65001 >nul
title MetaX AgentScope - Install Desktop Shortcuts
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\create-desktop-shortcuts.ps1"
if errorlevel 1 (
  echo.
  pause
)
exit /b %errorlevel%
