@echo off
setlocal
cd /d "%~dp0web" || exit /b 1
echo Close this window to stop the preview.
python -B -c "import http.server as h,webbrowser as b; s=h.ThreadingHTTPServer(('127.0.0.1',0),h.SimpleHTTPRequestHandler); url='http://127.0.0.1:'+str(s.server_port)+'/'; print(url,flush=True); b.open(url); s.serve_forever()"
if errorlevel 1 pause
