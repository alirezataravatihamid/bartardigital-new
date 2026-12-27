@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"
title BartarDigital V16 Verification

echo ================================================================
echo   BartarDigital V16 - Production Quality Gate
echo ================================================================

node tools\test-bulk-model.mjs
if errorlevel 1 goto :fail

node tools\ui-quality.mjs
if errorlevel 1 goto :fail

node tools\source-integrity.mjs all
if errorlevel 1 goto :fail
php tools\source-integrity.php
if errorlevel 1 goto :fail

set "TEST_CONFIGURATION=phpunit.sqlite.xml"
if /I "%~1"=="mysql" (
  php tools\verify-test-database.php
  if errorlevel 1 goto :fail
  set "TEST_CONFIGURATION=phpunit.xml"
) else (
  php -r "exit(extension_loaded('pdo_sqlite') ? 0 : 1);"
  if errorlevel 1 (
    echo [ERROR] Enable pdo_sqlite in PHP or configure .env.testing and run VERIFY-V16-WINDOWS.bat mysql.
    goto :fail
  )
)

pushd bartardigital-api
php artisan about >nul
if errorlevel 1 (popd & goto :fail)
php artisan route:list >nul
if errorlevel 1 (popd & goto :fail)
php artisan test --configuration %TEST_CONFIGURATION%
if errorlevel 1 (popd & goto :fail)
popd

pushd bartardigital-storefront
call "..\PNPM-WINDOWS.cmd" typecheck
if errorlevel 1 (popd & goto :fail)
call "..\PNPM-WINDOWS.cmd" lint
if errorlevel 1 (popd & goto :fail)
call "..\PNPM-WINDOWS.cmd" build
if errorlevel 1 (popd & goto :fail)
popd

pushd bartardigital-panel
call "..\PNPM-WINDOWS.cmd" typecheck
if errorlevel 1 (popd & goto :fail)
call "..\PNPM-WINDOWS.cmd" lint
if errorlevel 1 (popd & goto :fail)
set NEXT_PUBLIC_PANEL_MODE=main
call "..\PNPM-WINDOWS.cmd" build
if errorlevel 1 (popd & goto :fail)
set NEXT_PUBLIC_PANEL_MODE=seller
call "..\PNPM-WINDOWS.cmd" build
if errorlevel 1 (popd & goto :fail)
popd

if exist "%~dp0VERIFY-PACKAGE-MANIFEST-WINDOWS.ps1" (
  powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0VERIFY-PACKAGE-MANIFEST-WINDOWS.ps1"
  if errorlevel 1 goto :fail
)

echo.
echo [OK] All V16 checks passed.
exit /b 0

:fail
echo.
echo [ERROR] V16 verification failed. Do not deploy until the reported error is fixed.
exit /b 1
