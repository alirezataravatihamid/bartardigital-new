@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"
title BartarDigital V16 Update

echo ================================================================
echo   BartarDigital V16 - Update existing installation
echo ================================================================

if not exist "bartardigital-api\.env" (
  echo [ERROR] bartardigital-api\.env is missing. Use INSTALL-FIRST-TIME-WINDOWS.bat for a fresh install.
  pause
  exit /b 1
)

node tools\source-integrity.mjs all
if errorlevel 1 goto :fail
php tools\source-integrity.php
if errorlevel 1 goto :fail

pushd bartardigital-api
call composer install --no-interaction --prefer-dist --optimize-autoloader
if errorlevel 1 (popd & goto :fail)
call php artisan optimize:clear
call php artisan migrate --force
if errorlevel 1 (popd & goto :fail)
popd

pushd bartardigital-storefront
call "..\PNPM-WINDOWS.cmd" install --frozen-lockfile
if errorlevel 1 (popd & goto :fail)
popd

pushd bartardigital-panel
call "..\PNPM-WINDOWS.cmd" install --frozen-lockfile
if errorlevel 1 (popd & goto :fail)
popd

call VERIFY-V16-WINDOWS.bat
if errorlevel 1 goto :fail

echo.
echo [OK] V16 update completed. Run RUN-V16-WINDOWS.bat.
pause
exit /b 0

:fail
echo.
echo [ERROR] Update stopped because a quality check failed.
pause
exit /b 1
