@echo off
setlocal
cd /d "%~dp0" || exit /b 1
python -B -X utf8 audit.py
set "rc=%errorlevel%"
pause
exit /b %rc%
