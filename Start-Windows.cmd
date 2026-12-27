@echo off
cd /d "%~dp0"
rem Prefer the bundled venv so the global Node install is not required.
if exist "%~dp0.venv\node\node.exe" (
  set "VIRTUAL_ENV=%~dp0.venv"
  set "PATH=%~dp0.venv\node;%PATH%"
  set "npm_config_cache=%~dp0.venv\npm-cache"
  set "npm_config_prefix=%~dp0.venv\npm-global"
)
where node >nul 2>&1 || (echo Install Node.js 24 first. & pause & exit /b 1)
if not exist node_modules\express call npm install --no-audit --no-fund
if errorlevel 1 goto fail
rem Refresh the client and shared collision data without clearing local checks.
call ".\node_modules\.bin\vite.cmd" build client --outDir ../dist --no-emptyOutDir
if errorlevel 1 goto fail
set PORT=3000
start "" /b powershell -NoProfile -Command "Start-Sleep 2; Start-Process 'http://localhost:3000'"
call npm start
:fail
pause
