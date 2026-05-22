# 📱 Actualizar Íconos de la App

Esta guía te ayuda a cambiar el ícono de la aplicación en Android e iOS.

## 🚀 Método Automático (Recomendado)

### 1. Preparar tu logo
- Asegúrate de que `src/assets/images/logo_app.png` sea tu logo final
- Recomendado: imagen cuadrada de mínimo 1024x1024 píxeles
- Formato PNG con fondo transparente o del color deseado

### 2. Instalar dependencias
```bash
npm install
```

### 3. Generar íconos automáticamente
```bash
npm run generate-icons
```

Este comando:
- ✅ Redimensiona `logo_app.png` a todos los tamaños necesarios
- ✅ Crea íconos para Android (5 tamaños diferentes)
- ✅ Crea íconos para iOS (9 tamaños diferentes)
- ✅ Actualiza la configuración de iOS automáticamente

### 4. Limpiar y recompilar
```bash
# Para Android
npx react-native start --reset-cache
npm run android

# Para iOS
npx react-native start --reset-cache
npm run ios
```

### 5. Si no se actualiza
En algunos casos necesitas:
```bash
# Desinstalar la app del dispositivo/simulador
# Y volver a instalar

# O limpiar completamente el build
cd android && ./gradlew clean && cd ..
# Para iOS: limpiar desde Xcode
```

## 🛠️ Método Manual

Si prefieres hacerlo manualmente o el automático no funciona:

### Android
Reemplaza estos archivos con tu logo en los tamaños indicados:

```
android/app/src/main/res/
├── mipmap-mdpi/
│   ├── ic_launcher.png (48x48)
│   └── ic_launcher_round.png (48x48)
├── mipmap-hdpi/
│   ├── ic_launcher.png (72x72)
│   └── ic_launcher_round.png (72x72)
├── mipmap-xhdpi/
│   ├── ic_launcher.png (96x96)
│   └── ic_launcher_round.png (96x96)
├── mipmap-xxhdpi/
│   ├── ic_launcher.png (144x144)
│   └── ic_launcher_round.png (144x144)
└── mipmap-xxxhdpi/
    ├── ic_launcher.png (192x192)
    └── ic_launcher_round.png (192x192)
```

### iOS
Reemplaza estos archivos en `ios/CooperativaAgrariaAppCLI/Images.xcassets/AppIcon.appiconset/`:

```
AppIcon-20x20@2x.png (40x40)
AppIcon-20x20@3x.png (60x60)
AppIcon-29x29@2x.png (58x58)
AppIcon-29x29@3x.png (87x87)
AppIcon-40x40@2x.png (80x80)
AppIcon-40x40@3x.png (120x120)
AppIcon-60x60@2x.png (120x120)
AppIcon-60x60@3x.png (180x180)
AppIcon-1024x1024.png (1024x1024)
```

## 📝 Tamaños de Íconos

### Android
- **MDPI**: 48x48 (densidad base)
- **HDPI**: 72x72 (1.5x)
- **XHDPI**: 96x96 (2x)
- **XXHDPI**: 144x144 (3x)
- **XXXHDPI**: 192x192 (4x)

### iOS
- **20pt**: 40x40 (2x), 60x60 (3x) - Notificaciones
- **29pt**: 58x58 (2x), 87x87 (3x) - Configuración
- **40pt**: 80x80 (2x), 120x120 (3x) - Spotlight
- **60pt**: 120x120 (2x), 180x180 (3x) - Ícono principal
- **Marketing**: 1024x1024 - App Store

## 🎨 Consejos de Diseño

### Para Android
- **Ícono normal**: Puede tener cualquier forma
- **Ícono redondo**: Se recortará en círculo automáticamente
- Evita texto pequeño que no se lea en tamaños pequeños

### Para iOS
- **Forma**: Cuadrada (iOS aplica bordes redondeados automáticamente)
- **Sin transparencia**: iOS no permite fondos transparentes
- **Consistente**: Mantén el diseño reconocible en todos los tamaños

## ❓ Solución de Problemas

### El ícono no cambia
1. **Limpiar caché**: `npx react-native start --reset-cache`
2. **Desinstalar app**: Elimina la app del dispositivo completamente
3. **Reinstalar**: Vuelve a compilar e instalar
4. **Verificar archivos**: Asegúrate de que los archivos se crearon correctamente

### Error al generar íconos
1. **Verificar Sharp**: `npm list sharp`
2. **Reinstalar**: `npm install sharp --save-dev`
3. **Verificar logo**: Asegúrate de que `logo_app.png` existe y es válido

### Archivos no se crean
1. **Permisos**: Verifica permisos de escritura en las carpetas
2. **Rutas**: Ejecuta el comando desde la raíz del proyecto
3. **Manual**: Usa el método manual como alternativa

## 🔧 Comandos Útiles

```bash
# Generar íconos
npm run generate-icons

# Limpiar caché
npx react-native start --reset-cache

# Ver logs de Android
npm run android-logs

# Compilar para release
cd android && ./gradlew assembleRelease
``` 