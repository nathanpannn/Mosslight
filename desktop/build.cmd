@echo off
setlocal
pushd "%~dp0" || exit /b 1
if not defined NUGET_PACKAGES set "NUGET_PACKAGES=%USERPROFILE%\.nuget\packages"
set "SDK=%NUGET_PACKAGES%\microsoft.web.webview2\1.0.4370.26"
if not exist "%SDK%\build\native\x64\WebView2LoaderStatic.lib" (
  echo Restore the WebView2 SDK as described in desktop\README.md
  goto fail
)
if /i not "%VSCMD_ARG_TGT_ARCH%"=="x64" (
  for /f "usebackq tokens=*" %%v in (`"%ProgramFiles(x86)%\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath`) do call "%%v\Common7\Tools\VsDevCmd.bat" -arch=x64 -host_arch=x64 -no_logo
)
if /i not "%VSCMD_ARG_TGT_ARCH%"=="x64" (
  echo Run in an x64 Native Tools Command Prompt for Visual Studio.
  goto fail
)
if not exist out mkdir out
set /p "GAME_VERSION="<version.txt
if not "%~1"=="" set "GAME_VERSION=%~1"
>out\version.h echo #define VERSION_NUMBERS %GAME_VERSION:.=,%,0
>>out\version.h echo #define VERSION_TEXT "%GAME_VERSION%"
>>out\version.h echo #define NOTICES_TITLE "Mosslight %GAME_VERSION%  -  WebView2 SDK notices"
rc.exe /nologo /I "%SDK%" /fo out\Mosslight.res Mosslight.rc || goto fail
cl.exe /nologo /W4 /O2 /MT /EHsc /std:c++20 /utf-8 /DUNICODE /D_UNICODE ^
  /I "%SDK%\build\native\include" main.cpp updates.cpp /Foout\ ^
  /Feout\Mosslight-v%GAME_VERSION%-win-x64.exe out\Mosslight.res ^
  "%SDK%\build\native\x64\WebView2LoaderStatic.lib" ^
  /link /MANIFEST:EMBED /SUBSYSTEM:WINDOWS /OPT:REF /OPT:ICF /DYNAMICBASE /NXCOMPAT ^
  user32.lib gdi32.lib shlwapi.lib ole32.lib oleaut32.lib shell32.lib advapi32.lib version.lib || goto fail
if /i "%~2"=="test" (
  cl.exe /nologo /W4 /O1 /MT /EHsc /std:c++20 /utf-8 /DUNICODE /D_UNICODE ^
    updates.test.cpp /Foout\updates.test.obj /Feout\update-tests.exe out\Mosslight.res user32.lib /link /MANIFEST:EMBED || goto fail
  out\update-tests.exe || goto fail
  powershell.exe -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; $app=Start-Process -FilePath '.\out\Mosslight-v%GAME_VERSION%-win-x64.exe' -ArgumentList '--smoke-test' -WindowStyle Hidden -PassThru; $handle=$app.Handle; if(-not $app.WaitForExit(115000)){$app.Kill();throw 'Startup timeout'}; exit $app.ExitCode"
  if errorlevel 1 (
    if not "%GITHUB_ACTIONS%"=="true" goto fail
    echo ::warning::The runner could not verify a WebView2 frame. Check this build on a WebGL 2 Windows machine.
  ) else (
    echo OK  clean Windows profile rendered the embedded game
  )
)
popd
exit /b 0

:fail
popd
exit /b 1
