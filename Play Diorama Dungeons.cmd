@echo off
rem Starts Diorama Dungeons: Pocket Quests (the Windows version). Double-click this file.
cd /d "%~dp0"
if not exist "node_modules\electron\dist\electron.exe" (
  echo The game has not been set up in this folder yet. Run "npm install" here first.
  pause
  exit /b 1
)
start "" "node_modules\electron\dist\electron.exe" .
