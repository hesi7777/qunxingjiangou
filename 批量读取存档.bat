@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
set "STEAM_DATA="
if "%~1"=="" (
  for %%D in ("D:\Steam" "%ProgramFiles(x86)%\Steam" "%ProgramFiles%\Steam" "C:\Steam" "E:\Steam" "F:\Steam") do (
    if not defined STEAM_DATA if exist "%%~D\userdata\" set "STEAM_DATA=%%~D\userdata"
  )
)
if defined STEAM_DATA (
  python -B -X utf8 tools\measure_saves.py --steam-userdata "%STEAM_DATA%"
) else (
  python -B -X utf8 tools\measure_saves.py %*
)
if errorlevel 1 (
  echo Could not finish the save report.
  pause
  exit /b 1
)
pause
endlocal
