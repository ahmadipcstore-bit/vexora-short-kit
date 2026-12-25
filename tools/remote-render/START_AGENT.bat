@echo off
chcp 65001 >nul
title VEXORA render agent
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start_agent.ps1"
echo.
pause
