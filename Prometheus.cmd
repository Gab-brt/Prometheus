@echo off
setlocal
cd /d "%~dp0"
if not exist "dist\index.html" (
  echo Interface absente. Depuis les sources, lance pnpm install --ignore-scripts puis pnpm build. Pour le ZIP portable, extrais le dossier complet.
  pause
  exit /b 1
)
if not exist "server.mjs" (
  echo Serveur absent. Extrais le dossier complet.
  pause
  exit /b 1
)
set "runtime=%~dp0node.exe"
if not exist "%runtime%" set "runtime=%~dp0..\Prometheus-Windows\node.exe"
if not exist "%runtime%" set "runtime=node.exe"
if /i "%~1"=="--serve" goto serve
start "Prometheus - serveur local" /min "%ComSpec%" /d /c call "%~f0" --serve
exit /b
:serve
"%runtime%" --no-warnings server.mjs
if errorlevel 1 (
  echo Echec du demarrage. Verifie Node.js 24 et Microsoft Edge.
  pause
)
