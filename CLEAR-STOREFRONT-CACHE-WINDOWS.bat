@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0bartardigital-storefront"

echo =============================================================
echo   BartarDigital Storefront v1.3 - Clear UI Cache
 echo =============================================================
echo.
if exist ".next" (
  echo Removing .next cache...
  rmdir /s /q ".next"
)
if exist "node_modules\.cache" (
  echo Removing node_modules cache...
  rmdir /s /q "node_modules\.cache"
)
echo.
echo Cache cleared. Restart RUN-ALL-WINDOWS.bat or storefront dev server.
pause
