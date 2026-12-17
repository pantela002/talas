@echo off
setlocal
cd /d "%~dp0"
title Talas!
if not exist node_modules\ws\package.json (
  echo Instaliraj Node.js 20 ili noviji i pokreni npm ci u ovoj fascikli.
  pause
  exit /b 1
)
if exist .runtime\node.exe (
  ".runtime\node.exe" server.mjs --open
) else (
  node server.mjs --open
)
if errorlevel 1 pause
