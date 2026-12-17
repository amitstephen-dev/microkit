@echo off
setlocal
cd /d "%~dp0"
if not exist vendor mkdir vendor
echo Downloading QRCode.js into the local vendor folder...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Invoke-WebRequest -Uri 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js' -OutFile 'vendor\qrcode.min.js'"
if errorlevel 1 (
  echo Download failed. Check your internet connection and try again.
  pause
  exit /b 1
)
echo Done. QR generation will now run locally in your browser.
pause
