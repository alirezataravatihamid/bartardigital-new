@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0bartardigital-api"

where php >nul 2>nul || (echo [ERROR] PHP was not found in PATH.& pause & exit /b 1)
if not exist ".env" (echo [ERROR] Install the project first.& pause & exit /b 1)

for /f "tokens=2 delims==" %%v in ('findstr /B /C:"APP_ENV=" .env') do set "BD_APP_ENV=%%v"
if /I "%BD_APP_ENV%"=="production" (echo [ERROR] Demo products cannot be loaded in production.& pause & exit /b 1)

php artisan db:seed --class="Database\Seeders\DemoStoreSeeder" --force
if errorlevel 1 (echo [ERROR] Demo data could not be loaded.& pause & exit /b 1)
php artisan optimize:clear >nul 2>nul

echo.
echo Demo products, sellers, offers, reviews and editorial content are ready.
pause
