@echo off
setlocal
cd /d "%~dp0"
start "" "SnowLetter.code-workspace"
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" >nul 2>&1 || goto preview
if not exist "node_modules\.bin\vite.cmd" call npm.cmd ci --no-audit --no-fund || goto preview
call npm.cmd run dev
if not errorlevel 1 exit /b
:preview
start "" "Preview.html"
