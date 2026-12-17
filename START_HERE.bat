@echo off
setlocal EnableExtensions
title Element 26 - native app
REM ============================================================================
REM  ELEMENT 26 - NATIVE APP LAUNCHER (Windows)
REM  Double-click this file. Guide: docs\native\IPHONE-PREVIEW.md
REM  Nothing here costs money. Cloud builds (Advanced menu) ask you to type YES.
REM ============================================================================
cd /d "%~dp0"
set "ZIPURL=https://github.com/ichbleibhier/ShowcaseE26/archive/refs/heads/main.zip"

REM ---- Node.js: offer to install it automatically ------------------------------
where node >nul 2>nul
if not errorlevel 1 goto menu
echo.
echo  Node.js is needed and is not installed yet.
echo  I can install it for you now using Windows' own installer (winget).
echo  Windows may ask "Do you want to allow this app to make changes" - click Yes.
set "OK="
set /p OK=  Install Node.js now? Type Y and press Enter: 
if /i not "%OK%"=="Y" goto nonode
winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
echo.
echo  Done. CLOSE this window and double-click START_HERE.bat again.
pause
exit /b 0
:nonode
echo  Install Node.js LTS from https://nodejs.org then run this file again.
pause
exit /b 1

:menu
cls
echo.
echo   ELEMENT 26  -  native app
echo   ---------------------------------------------------------------
echo    1   Preview the app on my iPhone  (free, uses Expo Go)
echo    2   Update to the newest version
echo    3   Run all the checks
echo    4   Make a problem report  (saves a file on your Desktop)
echo    5   Advanced
echo    6   Sign in to Expo  (once; Expo Go needs a free Expo account)
echo    0   Quit
echo   ---------------------------------------------------------------
set "CHOICE="
set /p CHOICE=   Type a number and press Enter: 
if "%CHOICE%"=="1" goto preview
if "%CHOICE%"=="2" goto update
if "%CHOICE%"=="3" goto checks
if "%CHOICE%"=="4" goto report
if "%CHOICE%"=="5" goto advanced
if "%CHOICE%"=="6" goto expologin
if "%CHOICE%"=="0" exit /b 0
goto menu

:ensure
if exist "mobile\node_modules\expo\package.json" exit /b 0
echo.
echo  First run: downloading the app's building blocks. This takes a few minutes.
call :install
exit /b 0

:install
pushd packages\core
call npm ci --no-audit --no-fund
popd
pushd mobile
call npm ci --no-audit --no-fund
popd
exit /b 0

:preview
call :ensure
REM Expo Go refuses to open a project unless this PC is signed in to an Expo account.
pushd mobile
call npx expo whoami >nul 2>nul
set "WHO=%ERRORLEVEL%"
popd
if "%WHO%"=="0" goto previewgo
echo.
echo   Expo Go needs this PC signed in to a free Expo account (expo.dev/signup).
echo   Sign in with the SAME account in the Expo Go app on your iPhone.
set "OK="
set /p OK=   Sign in now? Type Y and press Enter (N to try anyway): 
if /i "%OK%"=="Y" call :dologin
:previewgo
echo.
echo   Is your iPhone on the SAME Wi-Fi as this PC?
echo     Y = yes (fastest)      N = no, or it did not connect last time
set "NET="
set /p NET=   Type Y or N and press Enter: 
echo.
echo   A QR code will appear below. On your iPhone:
echo     1. Open the Camera app and point it at the QR code.
echo     2. Tap the yellow "Open in Expo Go" banner.
echo   If Windows asks about the firewall for Node.js, tick "Private networks" and Allow.
echo   To stop: press Ctrl+C in this window, then Y.
echo.
pushd mobile
if /i "%NET%"=="N" goto tunnel
call npx expo start --go --lan
goto afterstart
:tunnel
call npx expo start --go --tunnel
:afterstart
popd
pause
goto menu

:expologin
call :ensure
call :dologin
pause
goto menu

:dologin
echo.
echo   Type your Expo username (or email) and password when asked.
echo   No account yet? Make a free one at https://expo.dev/signup first.
pushd mobile
call npx expo login
popd
exit /b 0

:update
echo.
echo  Downloading the newest version from GitHub...
REM  -Force on Expand-Archive: without it a half-written folder from an earlier run makes
REM  it stop and then fail again while tidying up, which is what "cannot find .gitignore"
REM  was. The catch prints what actually went wrong instead of blaming the internet.
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ErrorActionPreference='Stop'; $z=Join-Path $env:TEMP 'e26-native.zip'; $d=Join-Path $env:TEMP 'e26-native';" ^
  "try{" ^
  "Invoke-WebRequest -UseBasicParsing '%ZIPURL%' -OutFile $z; if(Test-Path $d){Remove-Item $d -Recurse -Force};" ^
  "Expand-Archive $z $d -Force; $src=(Get-ChildItem $d -Directory)[0].FullName;" ^
  "Copy-Item (Join-Path $src 'START_HERE.bat') (Join-Path $env:TEMP 'e26-START_HERE.bat') -Force;" ^
  "robocopy $src '%CD%' /E /XD node_modules .expo .expo-export /XF START_HERE.bat /NFL /NDL /NJH /NJS /NP | Out-Null; exit 0" ^
  "}catch{ Write-Host ''; Write-Host ('  What went wrong: ' + $_.Exception.Message); exit 1 }"
if errorlevel 1 goto updatefail
echo  Updated. Installing anything new...
call :install
echo.
echo  Done. This window will now close - double-click START_HERE.bat to open it again.
pause
copy /y "%TEMP%\e26-START_HERE.bat" "%~f0" >nul & exit /b 0
:updatefail
echo  The update did not finish. The line above says why. If it mentions a path that is
echo  too long, move this folder nearer the top of the drive (C:\Element26) and try again.
pause
goto menu

:checks
call :ensure
echo.
set "FAILED="
echo  --- 1/3 shared calculations match the website ---
pushd packages\core
call npm test
if errorlevel 1 set "FAILED=1"
popd
echo  --- 2/3 code check ---
pushd mobile
call npx tsc --noEmit
if errorlevel 1 set "FAILED=1"
echo  --- 3/3 app tests ---
call npx jest --forceExit
if errorlevel 1 set "FAILED=1"
popd
echo.
if defined FAILED echo   SOME CHECKS FAILED - choose 4 to make a problem report
if not defined FAILED echo   ALL CHECKS PASSED
pause
goto menu

:report
call :ensure
node tools\native\report.mjs
pause
goto menu

:advanced
cls
echo.
echo   ADVANCED
echo    1   Build check for iPhone and Android (nothing is uploaded)
echo    2   Cloud build: development app for iPhone  (needs paid Apple membership)
echo    3   Cloud build: Android test app (.apk)     (free Expo account)
echo    0   Back
set "A="
set /p A=   Type a number and press Enter: 
if "%A%"=="1" goto export
if "%A%"=="2" goto easios
if "%A%"=="3" goto easandroid
goto menu

:export
call :ensure
pushd mobile
call npx expo export --platform ios --output-dir .expo-export\ios
call npx expo export --platform android --output-dir .expo-export\android
popd
pause
goto menu

:easios
echo.
echo  This uploads the app to Expo's build servers and builds it for iPhone.
echo  It needs a free Expo account AND a paid Apple Developer membership
echo  (USD 99 a year, bought by you at developer.apple.com - this never buys it).
echo  Expo's free plan includes a limited number of builds a month.
set "OK="
set /p OK=  Type YES to continue: 
if /i not "%OK%"=="YES" goto menu
pushd mobile
call npx eas-cli@latest login
call npx eas-cli@latest build --profile development --platform ios
popd
pause
goto menu

:easandroid
echo.
echo  This builds an installable Android test app in Expo's cloud (free Expo account).
set "OK="
set /p OK=  Type YES to continue: 
if /i not "%OK%"=="YES" goto menu
pushd mobile
call npx eas-cli@latest login
call npx eas-cli@latest build --profile preview --platform android
popd
pause
goto menu
