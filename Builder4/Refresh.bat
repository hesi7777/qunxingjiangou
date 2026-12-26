@echo off
setlocal
cd /d "%~dp0" || exit /b 1
python -B -X utf8 upgrade.py --extract --preview
set "rc=%errorlevel%"
pause
exit /b %rc%
