@echo off
cd /d "%~dp0"
node scripts/brainrot/server.mjs --open
if errorlevel 1 pause
