# Componente GPS

## Descripción

El componente `GpsInput` permite a los usuarios capturar y mostrar coordenadas GPS (latitud, longitud y altitud). Incluye una interfaz intuitiva para mostrar ubicaciones guardadas y una pantalla de mapa completa para seleccionar nuevas ubicaciones.

## Uso

### Configuración en formularios

Para usar el componente en un formulario, configure el campo con `dataType: "Gps"`:

```json
{
  "formFieldID": "ubicacion_parcela",
  "description": "Ubicación de la parcela",
  "dataType": "Gps",
  "dataDef": "",
  "requiered": true,
  "when": "",
  "valid": "",
  "orden": 3
}
```

### Configuración en tablas

Para usar el componente en una tabla, configure la columna con `dataType: "Gps"`:

```json
{
  "fieldRef": "coordenadas_punto",
  "description": "Coordenadas del punto",
  "dataType": "Gps",
  "requiered": false,
  "orden": 4
}
```

## Funcionalidades

### 1. Estado inicial (sin ubicación)
- Muestra un botón con ícono de ubicación GPS
- Texto "Obtener ubicación GPS"
- Instrucciones para el usuario
- Borde punteado para indicar acción disponible

### 2. Pantalla de mapa GPS
Al tocar el botón se abre una pantalla completa con:
- **Mapa interactivo** con controles de zoom y brújula
- **Ubicación del usuario** (punto azul) si hay permisos
- **Marcador movible** para seleccionar ubicación
- **Información de coordenadas** en tiempo real
- **Botones de acción**:
  - "Mi ubicación": Centra el mapa en la ubicación actual
  - "Actualizar": Refresca la ubicación GPS
- **Instrucciones**: "Toca en el mapa para seleccionar una ubicación"

### 3. Ubicación guardada
Una vez seleccionada una ubicación, se muestra:
- **Información detallada** de las coordenadas:
  - Latitud con 6 decimales
  - Longitud con 6 decimales
  - Altitud en metros con 2 decimales
- **Botones de acción**:
  - "Ver en mapa": Abre el mapa con la ubicación marcada
  - "Eliminar": Elimina la ubicación guardada

### 4. Validación
- Soporte para campos requeridos
- Muestra mensajes de error si es necesario
- Integración con el sistema de validación del formulario

## Formato de datos

### Valor almacenado
Las coordenadas se almacenan como string JSON:
```json
{
  "latitude": "10.123456",
  "longitude": "-74.654321",
  "altitude": "150.25"
}
```

### Ejemplo de uso en código
```tsx
// Parsear coordenadas guardadas
const coordinates = JSON.parse(gpsValue);
const lat = parseFloat(coordinates.latitude);
const lng = parseFloat(coordinates.longitude);
const alt = parseFloat(coordinates.altitude);
```

## Permisos

### Android
Los siguientes permisos se agregan automáticamente al `AndroidManifest.xml`:
- `android.permission.ACCESS_FINE_LOCATION`
- `android.permission.ACCESS_COARSE_LOCATION`

### iOS
Los siguientes permisos se agregan automáticamente al `Info.plist`:
- `NSLocationWhenInUseUsageDescription`
- `NSLocationAlwaysAndWhenInUseUsageDescription`

## Configuración técnica

### Navegación
El componente utiliza un sistema de navegación global:
```tsx
import { setGpsNavigation } from '../components/form';

// En el useEffect del formulario
setGpsNavigation(navigation);
```

### Precisión de coordenadas
- **Latitud/Longitud**: 6 decimales (~1 metro de precisión)
- **Altitud**: 2 decimales (~centímetros de precisión)

### Configuración del mapa
```tsx
const mapConfig = {
  latitudeDelta: 0.0922,  // Zoom inicial
  longitudeDelta: 0.0421,
  enableHighAccuracy: true,
  timeout: 15000,
  maximumAge: 10000,
};
```

## Pantalla de mapa (GpsMapScreen)

### Características
- **Mapa completo**: Usa React Native Maps
- **Ubicación actual**: Muestra la posición del usuario
- **Selección interactiva**: Toca cualquier punto para seleccionar
- **Información en tiempo real**: Coordenadas actualizadas al seleccionar
- **Botones de navegación**: Cancelar y Guardar
- **Controles de mapa**: Zoom, brújula, escala

### Flujo de navegación
1. Usuario toca "Obtener ubicación GPS" en el formulario
2. Se abre GpsMapScreen con la ubicación actual
3. Usuario puede mover el marcador tocando en el mapa
4. Las coordenadas se actualizan en tiempo real
5. Usuario toca "Guardar" para confirmar
6. Regresa al formulario con las coordenadas seleccionadas

## Consideraciones

### Precisión
- La precisión depende del dispositivo y condiciones GPS
- La altitud puede variar según la señal GPS
- En interiores la precisión puede ser limitada

### Conectividad
- Requiere conexión a internet para mostrar mapas
- El GPS funciona sin conexión para obtener coordenadas
- Los mapas se cachean automáticamente

### Rendimiento
- El mapa se inicializa solo cuando es necesario
- Los permisos se solicitan dinámicamente
- Timeout configurado para evitar bloqueos

## Solución de problemas

### Error de Google Play Services
Si aparece un error como `IncompatibleClassChangeError` con `FusedLocationProviderClient`:
1. Limpiar el cache de React Native: `npx react-native start --reset-cache`
2. Limpiar el build de Android: `cd android && ./gradlew clean && cd ..`
3. Reconstruir la aplicación: `npx react-native run-android`
4. Verificar que uses `@react-native-community/geolocation` en lugar de `react-native-geolocation-service`

### Error de permisos
Si aparece un error de permisos de ubicación:
1. Verificar que los permisos estén configurados correctamente
2. Reiniciar la aplicación
3. Verificar configuración de ubicación del dispositivo
4. En desarrollo, limpiar el cache de React Native

### Mapa no se muestra
1. Verificar conexión a internet
2. Comprobar que las librerías de mapas estén instaladas
3. Verificar la configuración de API keys si es necesario
4. Revisar logs de consola para errores específicos

### GPS no funciona
1. Verificar que el GPS esté habilitado en el dispositivo
2. Salir al exterior para mejor señal
3. Verificar permisos de ubicación
4. Reiniciar el dispositivo si es necesario

### Coordenadas incorrectas
1. Verificar que el formato JSON sea válido
2. Comprobar que los valores sean números válidos
3. Verificar que no haya caracteres especiales
4. Regenerar las coordenadas si es necesario

## Librerías utilizadas

- **react-native-maps**: Para mostrar mapas interactivos
- **@react-native-community/geolocation**: Para obtener ubicación GPS (más estable)
- **react-native-permissions**: Para manejar permisos (ya instalada)

## Integración con otros componentes

El componente GPS se integra perfectamente con:
- **Formularios**: Como campo de entrada de coordenadas
- **Tablas**: Para registrar ubicaciones en registros
- **Validación**: Soporte completo para campos requeridos
- **Navegación**: Sistema de navegación integrado 