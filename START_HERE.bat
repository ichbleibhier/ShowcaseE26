@echo off
setlocal EnableExtensions
title Element 26 - native app
REM ============================================================================
REM  ELEMENT 26 - NATIVE APP LAUNCHER (Windows)
REM  Double-click this file. Nothing here costs money or publishes anything:
REM  options 5 and 6 only run after you type YES, and they use the Expo free plan.
REM  Full guide: docs\native\ASSESSMENT.md (section "Working from Windows").
REM ============================================================================
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js is not installed. Install the LTS version from https://nodejs.org
  echo  ^(22.13 or newer^), then double-click this file again.
  echo.
  pause & exit /b 1
)
for /f "delims=" %%v in ('node -v') do set NODEV=%%v
echo.
echo  Node %NODEV% found.

:menu
echo.
echo  ===================== ELEMENT 26 - NATIVE =====================
echo    1  Install or update everything (first time: do this)
echo    2  Run all the checks (core parity, app tests, typecheck)
echo    3  Start the app on your phone (Expo dev server + QR code)
echo    4  Check the bundles build for iPhone and Android (no upload)
echo    5  Build a development app for your iPhone in the cloud (EAS)
echo    6  Build a preview APK for Android in the cloud (EAS)
echo    7  Open the guide
echo    0  Quit
echo  ================================================================
set "CHOICE="
set /p CHOICE=  Choose a number: 
if "%CHOICE%"=="1" goto install
if "%CHOICE%"=="2" goto checks
if "%CHOICE%"=="3" goto start
if "%CHOICE%"=="4" goto export
if "%CHOICE%"=="5" goto easios
if "%CHOICE%"=="6" goto easandroid
if "%CHOICE%"=="7" goto guide
if "%CHOICE%"=="0" exit /b 0
goto menu

:install
pushd packages\core && call npm ci && popd
pushd mobile && call npm ci && popd
echo.
echo  Installed.
goto menu

:checks
echo.
echo  --- 1/3 shared core: web parity ---
pushd packages\core && call npm test
if errorlevel 1 (popd & echo  CORE CHECKS FAILED & goto menu)
popd
echo  --- 2/3 app typecheck ---
pushd mobile && call npx tsc --noEmit
if errorlevel 1 (popd & echo  TYPECHECK FAILED & goto menu)
echo  --- 3/3 app tests ---
call npx jest --forceExit
if errorlevel 1 (popd & echo  APP TESTS FAILED & goto menu)
popd
echo.
echo  All checks passed.
goto menu

:start
echo.
echo  Starting the dev server. On your iPhone, open the Element 26 development
echo  build (option 5) and scan the QR code with the Camera app.
pushd mobile && call npx expo start --dev-client
popd
goto menu

:export
pushd mobile
call npx expo export --platform ios --output-dir .expo-export\ios
call npx expo export --platform android --output-dir .expo-export\android
popd
goto menu

:easios
echo.
echo  This uploads the app to Expo's build servers and builds it for iPhone.
echo  It needs: a free Expo account, AND a paid Apple Developer membership
echo  (USD 99 a year, bought by you at developer.apple.com - this script never buys it).
echo  The Expo free plan includes a limited number of iOS builds a month; check
echo  https://expo.dev/pricing. Nothing is published to the App Store.
set "OK="
set /p OK=  Type YES to continue: 
if /i not "%OK%"=="YES" goto menu
pushd mobile
call npx eas-cli@latest login
call npx eas-cli@latest build --profile development --platform ios
popd
goto menu

:easandroid
echo.
echo  This builds an installable Android preview in Expo's cloud. It needs a free
echo  Expo account; no Google Play account is needed to install the APK by hand.
set "OK="
set /p OK=  Type YES to continue: 
if /i not "%OK%"=="YES" goto menu
pushd mobile
call npx eas-cli@latest login
call npx eas-cli@latest build --profile preview --platform android
popd
goto menu

:guide
start "" "docs\native\ASSESSMENT.md"
goto menu
