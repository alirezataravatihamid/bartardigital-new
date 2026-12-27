@echo off
setlocal EnableExtensions

where pnpm.cmd >nul 2>nul
if not errorlevel 1 (
  call pnpm.cmd %*
  exit /b %ERRORLEVEL%
)

where npx.cmd >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Neither pnpm nor npx was found. Reinstall Node.js with npm enabled.
  exit /b 1
)

call npx.cmd --yes pnpm@10.15.0 %*
exit /b %ERRORLEVEL%
