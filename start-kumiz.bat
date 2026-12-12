@echo off
title KUMIZ Finance Server
cd /d "%~dp0"
echo Menjalankan KUMIZ Finance Web App...
echo Buka di browser laptop: http://localhost:3001
start "" http://localhost:3001
node server/index.js
pause
