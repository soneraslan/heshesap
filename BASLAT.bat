@echo off
title HES Baslatici (DEBUG MODU)
color 1F
cls

echo  =====================================================
echo    HES EKIPMAN TASARIM PLATFORMU  v2.0
echo  =====================================================
echo.

:: Node.js kontrolü
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo  [HATA] Node.js bulunamadi!
    pause & exit /b 1
)
echo  [OK] Node.js hazir.

:: Port Temizliği (Powershell ile)
echo  Eski surecleri temizleniyor...
powershell -Command "Get-NetTCPConnection -LocalPort 5000, 3000 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }" >nul 2>&1
timeout /t 2 /nobreak >nul

:: Backend Kontrolü
cd /d "%~dp0backend"
echo.
echo  Backend baslatiliyor...
start "HES-Backend" cmd /k "node server.js"

:: Bekleme (Backend servisi ayağa kalkmalı)
timeout /t 5 /nobreak >nul

:: Frontend Kontrolü
cd /d "%~dp0frontend"
echo  Frontend baslatiliyor...
start "HES-Frontend" cmd /k "npm start"

echo.
echo  =====================================================
echo  SISTEM CALISMA KOMUTU VERILDI.
echo  1. Backend penceresinde hata var mi bakin.
echo  2. Frontend penceresinde hata var mi bakin.
echo  =====================================================
echo.
pause
