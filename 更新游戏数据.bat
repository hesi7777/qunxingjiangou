@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0" || exit /b 1
echo Extracting Stellaris data (read-only)...
python -B -X utf8 parser\extract_stellaris.py || goto failed
node tests/regression.cjs --refresh-assets || goto failed
echo Data updated and verified.
pause
exit /b 0

:failed
echo Update or verification failed. Do not deploy.
pause
exit /b 1
