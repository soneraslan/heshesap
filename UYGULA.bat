@echo off
title Network Error Duzeltme
color 2F
cls
echo.
echo  Network Error duzeltmesi uygulanıyor...
echo.
echo  Calistirmadan once HES platformunu DURDURUN.
echo.
echo  ENTER'a basin...
set /p "dummy="

:: api.js kopyala
copy /y "%~dp0frontend\src\utils\api.js" "%~dp0..\frontend\src\utils\api.js"
echo  [OK] api.js guncellendi.

:: server.js kopyala
copy /y "%~dp0backend\server.js" "%~dp0..\backend\server.js"
echo  [OK] server.js guncellendi.

echo.
echo  Simdi BASLAT.bat ile platformu yeniden baslatın.
echo.
echo  ENTER'a basin...
set /p "dummy="
