@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"

echo =============================================================
echo   BartarDigital V16 - First Time Installation
echo =============================================================
echo.

where php >nul 2>nul || (echo [ERROR] PHP was not found in PATH. Open Laragon Terminal and run this file again.& pause & exit /b 1)
where composer >nul 2>nul || (echo [ERROR] Composer 2 was not found in PATH.& pause & exit /b 1)
where node >nul 2>nul || (echo [ERROR] Node.js 22 or newer was not found in PATH.& pause & exit /b 1)
where npx.cmd >nul 2>nul || (echo [ERROR] npx was not found. Reinstall Node.js with npm enabled.& pause & exit /b 1)

for /f "tokens=1 delims=." %%v in ('node -p "process.versions.node"') do set "NODE_MAJOR=%%v"
if not defined NODE_MAJOR (echo [ERROR] Node.js version could not be detected.& pause & exit /b 1)
if %NODE_MAJOR% LSS 22 (echo [ERROR] Node.js 22 or newer is required.& pause & exit /b 1)

if not exist "%~dp0PNPM-WINDOWS.cmd" (
  echo [ERROR] PNPM-WINDOWS.cmd is missing from the project root.
  pause
  exit /b 1
)

if exist "%~dp0VERIFY-PACKAGE-MANIFEST-WINDOWS.ps1" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0VERIFY-PACKAGE-MANIFEST-WINDOWS.ps1"
  if errorlevel 1 (echo [ERROR] Package integrity check failed.& pause& exit /b 1)
)
node "%~dp0tools\source-integrity.mjs" all
if errorlevel 1 (echo [ERROR] Frontend source integrity check failed.& pause& exit /b 1)
php "%~dp0tools\source-integrity.php"
if errorlevel 1 (echo [ERROR] Laravel source integrity check failed.& pause& exit /b 1)

call "%~dp0PNPM-WINDOWS.cmd" --version
if errorlevel 1 (echo [ERROR] Portable pnpm could not start. Check the internet connection and npm cache permissions.& pause & exit /b 1)

echo [1/7] Preparing environment files...
if not exist "%~dp0bartardigital-api\.env" copy /Y "%~dp0bartardigital-api\.env.example" "%~dp0bartardigital-api\.env" >nul
if not exist "%~dp0bartardigital-storefront\.env.local" copy /Y "%~dp0bartardigital-storefront\.env.example" "%~dp0bartardigital-storefront\.env.local" >nul
if not exist "%~dp0bartardigital-panel\.env.local" copy /Y "%~dp0bartardigital-panel\.env.example" "%~dp0bartardigital-panel\.env.local" >nul

where mysql >nul 2>nul
if not errorlevel 1 (
  echo [2/7] Creating local MySQL database...
  mysql -u root -e "CREATE DATABASE IF NOT EXISTS bartardigital CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
  if errorlevel 1 (
    echo [ERROR] Database creation failed. Create a database named bartardigital in phpMyAdmin, then run this file again.
    pause
    exit /b 1
  )
) else (
  echo [2/7] MySQL command was not found in PATH.
  echo       Create an empty database named bartardigital in Laragon/phpMyAdmin.
  echo       Press any key after creating it.
  pause >nul
)

echo [3/7] Installing Laravel dependencies...
cd /d "%~dp0bartardigital-api"
call composer install --no-interaction --prefer-dist
if errorlevel 1 (echo [ERROR] Composer installation failed.& pause & exit /b 1)

call php artisan cache:clear >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Cache connection failed. Check CACHE_STORE in bartardigital-api\.env. Local installs can use file; redis requires php_redis and a running Redis server.
  pause
  exit /b 1
)

findstr /B /C:"APP_KEY=base64:" .env >nul 2>nul
if errorlevel 1 call php artisan key:generate --force
call php artisan config:clear >nul 2>nul
call php artisan route:clear >nul 2>nul
call php artisan view:clear >nul 2>nul
call php artisan event:clear >nul 2>nul
call php artisan migrate --seed --force
if errorlevel 1 (echo [ERROR] Migration or Seeder failed. Check MySQL and bartardigital-api\.env.& pause & exit /b 1)
call php artisan optimize:clear >nul 2>nul
call php artisan storage:link >nul 2>nul

echo [4/7] Installing Storefront dependencies...
cd /d "%~dp0bartardigital-storefront"
call "%~dp0PNPM-WINDOWS.cmd" install --frozen-lockfile
if errorlevel 1 (echo [ERROR] Storefront dependency installation failed.& pause & exit /b 1)

echo [5/7] Installing Admin and Seller Panel dependencies...
cd /d "%~dp0bartardigital-panel"
call "%~dp0PNPM-WINDOWS.cmd" install --frozen-lockfile
if errorlevel 1 (echo [ERROR] Panel dependency installation failed.& pause & exit /b 1)

echo [6/7] Checking Laravel routes and database...
cd /d "%~dp0bartardigital-api"
call php artisan route:list --path=api/v1 >nul
if errorlevel 1 (echo [ERROR] Laravel route check failed.& pause & exit /b 1)
call php artisan schedule:list >nul
if errorlevel 1 (echo [ERROR] Laravel scheduler check failed.& pause & exit /b 1)
call php artisan migrate:status >nul
if errorlevel 1 (echo [ERROR] Laravel database check failed.& pause & exit /b 1)

echo [7/7] Checking TypeScript projects...
cd /d "%~dp0bartardigital-storefront"
call "%~dp0PNPM-WINDOWS.cmd" typecheck
if errorlevel 1 (echo [ERROR] Storefront TypeScript check failed.& pause & exit /b 1)
cd /d "%~dp0bartardigital-panel"
call "%~dp0PNPM-WINDOWS.cmd" typecheck
if errorlevel 1 (echo [ERROR] Panel TypeScript check failed.& pause & exit /b 1)

echo.
echo =============================================================
echo   Installation completed successfully.
echo   Demo products were loaded for the local environment.
echo   Run RUN-ALL-WINDOWS.bat
echo =============================================================
pause
