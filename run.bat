@echo off
rem PANCA TALENT: pasang dependensi, siapkan database PostgreSQL, jalankan API + client. Butuh Node.js 22.12+ & PostgreSQL.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js belum terpasang. Unduh versi LTS di https://nodejs.org lalu jalankan ulang.
  pause
  exit /b 1
)
node scripts\start.mjs
if errorlevel 1 pause
