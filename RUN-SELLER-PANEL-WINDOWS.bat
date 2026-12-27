@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0bartardigital-panel"
if not exist node_modules (echo [ERROR] Run INSTALL-FIRST-TIME-WINDOWS.bat first.& pause& exit /b 1)
set NEXT_PUBLIC_PANEL_MODE=seller
call "%~dp0PNPM-WINDOWS.cmd" exec next dev --webpack -p 3002
