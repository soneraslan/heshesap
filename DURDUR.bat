@echo off
title HES Durdur (DEBUG MODU)
color 4F
echo.
echo  HES Platform durduruluyor...
echo.

powershell -Command "Get-NetTCPConnection -LocalPort 5000, 3000 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }"

echo.
echo  [OK] Portlar (5000, 3000) temizlendi.
echo.
pause
