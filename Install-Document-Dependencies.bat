@echo off
setlocal
cd /d "%~dp0"
if not exist vendor mkdir vendor
echo Downloading pinned docx browser library...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ProgressPreference='SilentlyContinue'; Invoke-WebRequest -Uri 'https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js' -OutFile 'vendor\docx.umd.js'"
if errorlevel 1 (
  echo Download failed. Check your internet connection and try again.
  pause
  exit /b 1
)
echo.
echo Document dependency installed. Restart MicroKit.
pause
