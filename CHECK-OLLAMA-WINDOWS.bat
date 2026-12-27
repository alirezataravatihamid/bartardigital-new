@echo off
setlocal EnableExtensions
chcp 65001 >nul

echo =============================================================
echo   BartarDigital AI - Ollama Connection Check
echo =============================================================
where curl.exe >nul 2>nul || (echo [ERROR] curl.exe was not found.& pause & exit /b 1)

curl.exe --silent --fail http://127.0.0.1:11434/api/tags > "%TEMP%\bartardigital-ollama.json"
if errorlevel 1 (
  echo [ERROR] Ollama is not available at http://127.0.0.1:11434
  echo Install and start Ollama, then run: ollama pull qwen3:4b
  pause
  exit /b 1
)

echo [OK] Ollama API is available.
findstr /I /C:"qwen3:4b" "%TEMP%\bartardigital-ollama.json" >nul
if errorlevel 1 (
  echo [WARNING] qwen3:4b was not found.
  echo Run: ollama pull qwen3:4b
) else (
  echo [OK] qwen3:4b is installed.
)

del "%TEMP%\bartardigital-ollama.json" >nul 2>nul
pause
