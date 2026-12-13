@echo off
cd /d "%~dp0"
if exist "Runtime\python.exe" (
 "Runtime\python.exe" bridge\start.py %*
 pause
 exit /b
)
where py >nul 2>nul
if errorlevel 1 (
 python bridge\start.py %*
) else (
 py -3 bridge\start.py %*
)
pause
