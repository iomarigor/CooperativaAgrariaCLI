@echo off
echo Limpiando proyecto React Native...
echo.

echo 1. Deteniendo procesos de React Native...
taskkill /F /IM node.exe 2>nul
taskkill /F /IM java.exe 2>nul

echo 2. Limpiando cache de React Native...
call npx react-native start --reset-cache --port 8081 > nul 2>&1 &
timeout 3 > nul
taskkill /F /IM node.exe 2>nul

echo 3. Limpiando build de Android...
cd android
call gradlew clean
cd ..

echo 4. Limpiando node_modules...
rmdir /S /Q node_modules 2>nul
rmdir /S /Q android\.gradle 2>nul
rmdir /S /Q android\app\build 2>nul

echo 5. Reinstalando dependencias...
call npm install

echo 6. Limpiando cache de npm...
call npm start -- --reset-cache &
timeout 5 > nul
taskkill /F /IM node.exe 2>nul

echo.
echo ¡Proyecto limpiado exitosamente!
echo Ahora puedes ejecutar: npx react-native run-android
echo.
pause 