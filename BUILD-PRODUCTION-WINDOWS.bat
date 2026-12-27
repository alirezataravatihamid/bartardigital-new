@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"

echo [1/3] Building Storefront...
cd /d "%~dp0bartardigital-storefront"
call "%~dp0PNPM-WINDOWS.cmd" build
if errorlevel 1 goto :failed

echo [2/3] Building Admin and Seller panels...
cd /d "%~dp0bartardigital-panel"
call "%~dp0PNPM-WINDOWS.cmd" build:production:all
if errorlevel 1 goto :failed

echo [3/3] Optimizing Laravel...
cd /d "%~dp0bartardigital-api"
call php artisan optimize
if errorlevel 1 goto :failed

echo Production builds completed successfully.
pause
exit /b 0

:failed
echo [ERROR] Production build failed. Read the error above.
pause
exit /b 1
