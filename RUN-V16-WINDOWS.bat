@echo off
setlocal
cd /d "%~dp0"
call "%~dp0RUN-ALL-WINDOWS.bat"
exit /b %errorlevel%
