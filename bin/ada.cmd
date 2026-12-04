@echo off
setlocal
where.exe node.exe >nul 2>&1
if errorlevel 1 (
  >&2 echo Ada requires Node.js 22.13 or later on PATH.
  exit /b 1
)
node.exe --experimental-strip-types --disable-warning=ExperimentalWarning "%~dp0..\cli\main.mjs" %*
exit /b %ERRORLEVEL%
