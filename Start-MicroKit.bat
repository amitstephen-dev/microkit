@echo off
cd /d "%~dp0"
echo Building MicroKit tool library...
py build_registry.py
if errorlevel 1 (
  echo.
  echo Registry build failed. Check the error above.
  pause
  exit /b 1
)
echo.
echo Starting MicroKit at http://localhost:8000
echo Keep this window open while using MicroKit.
py -m http.server 8000
pause
