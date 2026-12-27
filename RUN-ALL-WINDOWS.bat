@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"

node tools\source-integrity.mjs all
if errorlevel 1 (echo [ERROR] Source integrity check failed. Fix the reported missing files first.& pause& exit /b 1)
php tools\source-integrity.php
if errorlevel 1 (echo [ERROR] Laravel source integrity check failed.& pause& exit /b 1)

if not exist "bartardigital-api\vendor\autoload.php" (echo [ERROR] First run INSTALL-FIRST-TIME-WINDOWS.bat& pause& exit /b 1)
if not exist "bartardigital-storefront\node_modules" (echo [ERROR] Storefront dependencies are missing. Run the installer.& pause& exit /b 1)
if not exist "bartardigital-panel\node_modules" (echo [ERROR] Panel dependencies are missing. Run the installer.& pause& exit /b 1)

echo Starting BartarDigital services...
start "BartarDigital API - 8000" cmd /k "cd /d ""%~dp0bartardigital-api"" && php artisan serve --host=127.0.0.1 --port=8000"
start "BartarDigital Queue" cmd /k "cd /d ""%~dp0bartardigital-api"" && php artisan queue:work --queue=critical,notifications,default,exports --tries=3 --timeout=120"
start "BartarDigital Scheduler" cmd /k "cd /d ""%~dp0bartardigital-api"" && php artisan schedule:work"
start "BartarDigital Storefront - 3000" cmd /k "cd /d ""%~dp0bartardigital-storefront"" && call ""%~dp0PNPM-WINDOWS.cmd"" dev"
start "BartarDigital Admin - 3001" cmd /k "cd /d ""%~dp0bartardigital-panel"" && set NEXT_PUBLIC_PANEL_MODE=main&& call ""%~dp0PNPM-WINDOWS.cmd"" exec next dev --webpack -p 3001"
start "BartarDigital Seller - 3002" cmd /k "cd /d ""%~dp0bartardigital-panel"" && set NEXT_PUBLIC_PANEL_MODE=seller&& call ""%~dp0PNPM-WINDOWS.cmd"" exec next dev --webpack -p 3002"

timeout /t 8 /nobreak >nul
start "" http://localhost:3000
start "" http://localhost:3001/login
start "" http://localhost:3002/login
start "" http://127.0.0.1:8000/api/v1/health

echo All services were started in separate windows.
