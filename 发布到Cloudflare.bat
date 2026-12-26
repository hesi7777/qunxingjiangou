@echo off
setlocal
cd /d "%~dp0" || exit /b 1
echo Checking the build before deploying to hesi-stellaris.pages.dev ...
for %%F in (web/conditions.js web/strength.js web/app.js) do (
  node --check %%F || goto failed
)
node tests/regression.cjs --refresh-assets || goto failed
call npx.cmd -y wrangler pages deploy web --project-name=hesi-stellaris --branch=main
if errorlevel 1 goto failed
echo Deployment submitted. Verify the live site and record the deployment ID in AGENTS.md.
pause
exit /b 0

:failed
echo Check or deployment failed. See the message above.
pause
exit /b 1
