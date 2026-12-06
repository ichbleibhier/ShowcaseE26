@echo off
rem Element 26 review center. Double-click to start, close the window to stop.
rem Needs Node.js (https://nodejs.org, the LTS installer). Nothing is installed by this file.
rem
rem IT SHOWS THE LATEST WORK, NOT WHATEVER THIS FOLDER HAPPENS TO HOLD. The work under review
rem lives on its own branch, so a copy of the app pulled weeks ago showed weeks-old screens.
rem When Git is available this fetches the review branch into a separate folder
rem (.review-latest, next to this one) and serves that. Your own files are never changed.
setlocal
set BRANCH=claude/magical-clarke-exdk0l
cd /d "%~dp0.."
set ROOT=%CD%
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install the LTS version from https://nodejs.org and run this again.
  echo Or open review\index.html directly in your browser - choices are then kept in the browser
  echo and you can use "Export feedback" to save them.
  pause
  exit /b 1
)
where git >nul 2>nul
if errorlevel 1 goto serve
git rev-parse --git-dir >nul 2>nul
if errorlevel 1 goto serve
echo Getting the latest version under review...
git fetch origin %BRANCH%
if errorlevel 1 (
  echo Could not reach GitHub - showing the version already on this computer.
  goto serve
)
if exist ".review-latest\.git" (
  git -C .review-latest checkout --quiet --detach FETCH_HEAD
) else (
  git worktree add --detach .review-latest FETCH_HEAD
)
if exist ".review-latest\review\serve.mjs" set ROOT=%CD%\.review-latest
:serve
cd /d "%ROOT%"
echo Showing: %ROOT%
start "" http://localhost:2626/review/
node review\serve.mjs
pause
