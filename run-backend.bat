@echo off
setlocal
cd /d "%~dp0"

where pwsh.exe >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    pwsh.exe -NoProfile -File "%~dp0run-backend.ps1"
) else (
    powershell.exe -NoProfile -File "%~dp0run-backend.ps1"
)
pause
