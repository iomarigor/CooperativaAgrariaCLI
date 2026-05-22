#!/bin/bash

echo "Limpiando proyecto React Native..."
echo ""

echo "1. Deteniendo procesos de React Native..."
pkill -f "react-native" 2>/dev/null || true
pkill -f "node" 2>/dev/null || true

echo "2. Limpiando cache de React Native..."
npx react-native start --reset-cache &
sleep 3
pkill -f "node" 2>/dev/null || true

echo "3. Limpiando build de Android..."
cd android
./gradlew clean
cd ..

echo "4. Limpiando node_modules..."
rm -rf node_modules
rm -rf android/.gradle
rm -rf android/app/build

echo "5. Reinstalando dependencias..."
npm install

echo "6. Limpiando cache de npm..."
npm start -- --reset-cache &
sleep 5
pkill -f "node" 2>/dev/null || true

echo ""
echo "¡Proyecto limpiado exitosamente!"
echo "Ahora puedes ejecutar: npx react-native run-android"
echo "" 