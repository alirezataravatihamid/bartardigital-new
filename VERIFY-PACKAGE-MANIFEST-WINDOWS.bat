@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0VERIFY-PACKAGE-MANIFEST-WINDOWS.ps1"
if errorlevel 1 (
  echo.
  echo [ERROR] Package files are incomplete or changed.
  pause
  exit /b 1
)
echo.
pause
exit /b 0
