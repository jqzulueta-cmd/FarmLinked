@echo off
rem Double-click after any change: exports the database, builds the pages, zips the whole system into backups\
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\make-zip.ps1"
pause
