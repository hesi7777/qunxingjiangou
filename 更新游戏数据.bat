@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Extracting Stellaris data (read-only)...
python parser\extract_stellaris.py
pause
