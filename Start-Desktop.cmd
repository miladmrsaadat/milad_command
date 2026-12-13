@echo off
setlocal
cd /d "%~dp0"
set "MC_NATIVE=1"
if exist "Runtime\python.exe" (
 "Runtime\python.exe" bridge\start.py %*
) else (
 py -3 bridge\start.py %*
)
pause
