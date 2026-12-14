@echo off
title Raitha Mitra
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Opening the download page...
  echo Install the LTS version, then double-click this file again.
  start https://nodejs.org
  pause
  exit /b 1
)

if not exist "client\node_modules" goto setup
if not exist "server\node_modules" goto setup
if not exist "node_modules" goto setup
goto run

:setup
echo Installing (first run only, 1-2 minutes)...
call npm run setup
if errorlevel 1 (
  echo.
  echo Setup failed. Take a photo of the error above and ask for help.
  pause
  exit /b 1
)

:run
echo Closing any old copy that is still running on ports 5000 / 5173...
for %%P in (5000 5173) do (
  for /f "tokens=5" %%A in ('netstat -ano ^| findstr ":%%P " ^| findstr LISTENING') do taskkill /F /PID %%A >nul 2>nul
)
echo.
echo Starting Raitha Mitra. Keep this window open.
echo Open Google Chrome and go to  http://localhost:5173
start "" cmd /c "timeout /t 8 >nul & start http://localhost:5173"
call npm run dev
echo.
echo The app has stopped. If you see an error above, take a photo of it and ask for help.
pause
