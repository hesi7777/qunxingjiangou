@echo off
setlocal
cd /d "%~dp0web" || exit /b 1
echo Close this window to stop the preview.
python -B -c "import http.server as h,webbrowser as b; s=h.ThreadingHTTPServer(('127.0.0.1',8765),h.SimpleHTTPRequestHandler); url='http://127.0.0.1:'+str(s.server_port)+'/'; print(url,flush=True); b.open(url); s.serve_forever()"
if errorlevel 1 (
  echo Close any existing preview on port 8765 and try again.
  echo To use a temporary port with separate saves, press any key.
  pause >nul
  python -B -c "import http.server as h,webbrowser as b; s=h.ThreadingHTTPServer(('127.0.0.1',0),h.SimpleHTTPRequestHandler); url='http://127.0.0.1:'+str(s.server_port)+'/'; print(url,flush=True); b.open(url); s.serve_forever()"
  if errorlevel 1 pause
)
