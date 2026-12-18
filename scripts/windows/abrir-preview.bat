@echo off
rem CastelOmega DS v2 - Kitchen Sink. Doble clic para abrir la preview.
setlocal
cd /d "%~dp0"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0abrir-preview.ps1"
if errorlevel 1 pause
endlocal
