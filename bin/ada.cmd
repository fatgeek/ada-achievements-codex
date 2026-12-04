@echo off
setlocal
set "ada_node=%ADA_NODE%"
if not defined ada_node (
  where.exe node.exe >nul 2>&1
  if errorlevel 1 (
    >&2 echo Ada requires Node.js 22.13 or later on PATH, or an ADA_NODE executable.
    exit /b 1
  )
  set "ada_node=node.exe"
)
"%ada_node%" "%~dp0..\cli\check-node.cjs"
if errorlevel 1 exit /b 1
"%ada_node%" --experimental-strip-types --disable-warning=ExperimentalWarning "%~dp0..\cli\main.mjs" %*
exit /b %ERRORLEVEL%
