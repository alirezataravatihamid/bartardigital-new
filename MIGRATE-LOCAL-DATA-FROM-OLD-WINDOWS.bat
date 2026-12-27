@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"
title BartarDigital - Migrate Local Data From Old Folder

set "OLD=%~dp0..\bartardigital-old"
if not "%~1"=="" set "OLD=%~1"

if not exist "%OLD%\bartardigital-api" (
  echo [ERROR] Old project was not found at:
  echo %OLD%
  echo.
  echo Rename the old folder to bartardigital-old or run:
  echo MIGRATE-LOCAL-DATA-FROM-OLD-WINDOWS.bat "C:\path\to\old-project"
  pause
  exit /b 1
)

echo Source: %OLD%
echo Target: %~dp0

echo [1/5] Copying Laravel environment...
if exist "%OLD%\bartardigital-api\.env" copy /Y "%OLD%\bartardigital-api\.env" "%~dp0bartardigital-api\.env" >nul

echo [2/5] Copying Storefront environment...
if exist "%OLD%\bartardigital-storefront\.env.local" copy /Y "%OLD%\bartardigital-storefront\.env.local" "%~dp0bartardigital-storefront\.env.local" >nul

echo [3/5] Copying Panel environment...
if exist "%OLD%\bartardigital-panel\.env.local" copy /Y "%OLD%\bartardigital-panel\.env.local" "%~dp0bartardigital-panel\.env.local" >nul

echo [4/5] Copying uploaded/public storage...
if exist "%OLD%\bartardigital-api\storage\app\public" robocopy "%OLD%\bartardigital-api\storage\app\public" "%~dp0bartardigital-api\storage\app\public" /E /COPY:DAT /R:2 /W:1 /NFL /NDL /NJH /NJS >nul
set "RC=%ERRORLEVEL%"
if %RC% GEQ 8 (
  echo [ERROR] Copying public storage failed with robocopy code %RC%.
  pause
  exit /b %RC%
)

echo [5/5] Copying private application storage...
if exist "%OLD%\bartardigital-api\storage\app\private" robocopy "%OLD%\bartardigital-api\storage\app\private" "%~dp0bartardigital-api\storage\app\private" /E /COPY:DAT /R:2 /W:1 /NFL /NDL /NJH /NJS >nul
set "RC=%ERRORLEVEL%"
if %RC% GEQ 8 (
  echo [ERROR] Copying private storage failed with robocopy code %RC%.
  pause
  exit /b %RC%
)


echo.
echo [OK] Environment files and local uploaded files were migrated.
echo MySQL data is not copied because it remains in the existing Laragon database.
echo.
pause
exit /b 0
