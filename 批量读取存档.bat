@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
if not "%~1"=="" (
  python -B -X utf8 tools\measure_saves.py "%~1"
) else if exist "D:\Steam\userdata\" (
  python -B -X utf8 tools\measure_saves.py --steam-userdata "D:\Steam\userdata"
) else (
  python -B -X utf8 tools\measure_saves.py
)
if errorlevel 1 (
  echo Could not finish the save report.
  pause
  exit /b 1
)
pause
endlocal
