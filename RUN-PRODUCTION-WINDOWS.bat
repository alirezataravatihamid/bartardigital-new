@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"

echo =============================================================
echo   BartarDigital - Production-like Local Run

echo =============================================================
echo This runs pre-built Next applications instead of next dev.
echo.

if not exist "%~dp0bartardigital-storefront\.next\BUILD_ID" (
  echo [ERROR] Storefront production build was not found.
  echo Run BUILD-PRODUCTION-WINDOWS.bat first.
  pause
  exit /b 1
)
if not exist "%~dp0bartardigital-panel\.next-main\BUILD_ID" (
  echo [ERROR] Admin production build was not found.
  echo Run BUILD-PRODUCTION-WINDOWS.bat first.
  pause
  exit /b 1
)
if not exist "%~dp0bartardigital-panel\.next-seller\BUILD_ID" (
  echo [ERROR] Seller production build was not found.
  echo Run BUILD-PRODUCTION-WINDOWS.bat first.
  pause
  exit /b 1
)

cd /d "%~dp0bartardigital-api"
call php artisan optimize
if errorlevel 1 (echo [ERROR] Laravel optimize failed.& pause & exit /b 1)

start "BartarDigital API - 8000" cmd /k "cd /d ""%~dp0bartardigital-api"" && php artisan serve --host=127.0.0.1 --port=8000"
start "BartarDigital Queue" cmd /k "cd /d ""%~dp0bartardigital-api"" && php artisan queue:work --queue=critical,notifications,default,exports --tries=3 --timeout=120"
start "BartarDigital Scheduler" cmd /k "cd /d ""%~dp0bartardigital-api"" && php artisan schedule:work"
start "BartarDigital Storefront PROD - 3000" cmd /k "cd /d ""%~dp0bartardigital-storefront"" && call ""%~dp0PNPM-WINDOWS.cmd"" start"
start "BartarDigital Admin PROD - 3001" cmd /k "cd /d ""%~dp0bartardigital-panel"" && set NEXT_PUBLIC_PANEL_MODE=main&& call ""%~dp0PNPM-WINDOWS.cmd"" exec next start -p 3001"
start "BartarDigital Seller PROD - 3002" cmd /k "cd /d ""%~dp0bartardigital-panel"" && set NEXT_PUBLIC_PANEL_MODE=seller&& call ""%~dp0PNPM-WINDOWS.cmd"" exec next start -p 3002"

timeout /t 3 /nobreak >nul
start "" http://localhost:3000
start "" http://localhost:3001/login
start "" http://localhost:3002/login

echo.
echo Production-like services started. This is the correct mode for speed comparison.
pause
