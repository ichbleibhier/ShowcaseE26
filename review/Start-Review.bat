@echo off
rem Element 26 review center. Double-click to start, close the window to stop.
rem Needs Node.js (https://nodejs.org, the LTS installer). Nothing is installed by this file.
cd /d "%~dp0.."
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install the LTS version from https://nodejs.org and run this again.
  echo Or open review\index.html directly in your browser - choices are then kept in the browser
  echo and you can use "Export feedback" to save them.
  pause
  exit /b 1
)
start "" http://localhost:2626/review/
node review\serve.mjs
pause
