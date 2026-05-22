# Configuración del Componente GPS

## Problema
El componente GPS con `dataType: "Gps"` usa Google Maps y requiere una API key para funcionar correctamente.

## Error Común
```
API key not found. Check that <meta-data android:name="com.google.android.geo.API_KEY" android:value="YOUR_API_KEY"/> is in the <application> element of AndroidManifest.xml
```

## Solución Paso a Paso

### 1. Obtener API Key de Google Maps

1. **Acceder a Google Cloud Console**
   - Ve a https://console.cloud.google.com/
   - Inicia sesión con tu cuenta Google

2. **Crear o seleccionar proyecto**
   - Crea un nuevo proyecto o selecciona uno existente
   - Anota el nombre del proyecto

3. **Habilitar APIs necesarias**
   - Ve a **"APIs & Services" > "Library"**
   - Busca y habilita:
     - `Maps SDK for Android`
     - `Maps SDK for iOS` (si usarás iOS)
     - `Places API` (opcional, pero recomendado)

4. **Crear API Key**
   - Ve a **"APIs & Services" > "Credentials"**
   - Haz clic en **"+ CREATE CREDENTIALS" > "API Key"**
   - Copia la API key generada

5. **Configurar restricciones (Recomendado)**
   - Haz clic en la API key creada
   - En **"API restrictions"**, selecciona las APIs habilitadas
   - En **"Application restrictions"**, selecciona "Android apps"
   - Añade tu package name (ejemplo: `com.cooperativaagrariaappcli`)

### 2. Configurar API Key en Android

#### Opción A: Directamente en AndroidManifest.xml
Reemplaza `YOUR_GOOGLE_MAPS_API_KEY_HERE` en el archivo `android/app/src/main/AndroidManifest.xml`:

```xml
<meta-data
  android:name="com.google.android.geo.API_KEY"
  android:value="AIzaSyC4YjA12345678901234567890123456789" />
```

#### Opción B: Usar variables de entorno (Recomendado)
1. Crea un archivo `android/local.properties` (si no existe)
2. Añade tu API key:
   ```
   GOOGLE_MAPS_API_KEY=AIzaSyC4YjA12345678901234567890123456789
   ```

3. Modifica `android/app/build.gradle`:
   ```gradle
   android {
     ...
     defaultConfig {
       ...
       resValue "string", "google_maps_api_key", (project.findProperty("GOOGLE_MAPS_API_KEY") ?: "")
     }
   }
   ```

4. Modifica `AndroidManifest.xml`:
   ```xml
   <meta-data
     android:name="com.google.android.geo.API_KEY"
     android:value="@string/google_maps_api_key" />
   ```

### 3. Configurar para iOS (si es necesario)

1. Añade la API key en `ios/CooperativaAgrariaAppCLI/Info.plist`:
   ```xml
   <key>GMSApiKey</key>
   <string>YOUR_GOOGLE_MAPS_API_KEY_HERE</string>
   ```

2. Añade los permisos de ubicación:
   ```xml
   <key>NSLocationWhenInUseUsageDescription</key>
   <string>Esta aplicación necesita acceso a la ubicación para mostrar el mapa.</string>
   <key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
   <string>Esta aplicación necesita acceso a la ubicación para mostrar el mapa.</string>
   ```

### 4. Limpiar y Reconstruir

Después de configurar la API key:

```bash
# Limpiar proyecto
cd android
./gradlew clean
cd ..

# Reconstruir para Android
npx react-native run-android
```

### 5. Verificar Configuración

Para probar que funciona:
1. Abre la aplicación
2. Ve a un formulario que tenga un campo GPS
3. Toca "Obtener ubicación GPS"
4. Debería abrir el mapa sin errores

## Características del Componente GPS

### Funcionalidades:
- **Obtener ubicación actual**: Usa el GPS del dispositivo
- **Seleccionar ubicación**: Permite seleccionar manualmente en el mapa
- **Visualizar coordenadas**: Muestra latitud, longitud y altitud
- **Guardar ubicación**: Almacena como JSON string

### Formato de datos:
```json
{
  "latitude": "-12.046374",
  "longitude": "-77.042793",
  "altitude": "150.00"
}
```

### Permisos requeridos:
- `ACCESS_FINE_LOCATION`: Para GPS preciso
- `ACCESS_COARSE_LOCATION`: Para ubicación aproximada
- `INTERNET`: Para cargar mapas

## Solución de Problemas

### Error: "API key not found"
- Verifica que la API key esté correctamente configurada
- Revisa que las APIs estén habilitadas en Google Cloud Console
- Limpia y reconstruye el proyecto

### Error: "Location permission denied"
- Verifica que los permisos estén en AndroidManifest.xml
- Acepta los permisos cuando la app los solicite

### El mapa no se muestra
- Verifica tu conexión a internet
- Revisa que la API key tenga permisos para tu paquete
- Comprueba que Maps SDK esté habilitado

### GPS no funciona en emulador
- Usa un dispositivo real para mejores resultados
- En emulador, configura ubicación mock en configuración

## Costos

Google Maps tiene cuotas gratuitas:
- 28,000 cargas de mapa por mes (gratis)
- Después: $7 por 1,000 cargas adicionales

Para desarrollo y pruebas, la cuota gratuita es suficiente.

## Seguridad

### Recomendaciones:
- Usa restricciones de API key
- No commits la API key en el código
- Usa variables de entorno
- Monitorea el uso en Google Cloud Console

### Restricciones recomendadas:
- Restricción de aplicación: Solo tu package name
- Restricción de API: Solo Maps SDK for Android
- Regenerar API key si se compromete 