# Mejoras al Componente de Fotografías

## Problema Anterior
El componente `PhotoInput` con `dataType: "Fhoto"` tenía los siguientes problemas:
- Las imágenes se guardaban como URI temporal del image picker
- No se almacenaban permanentemente en el dispositivo
- Las imágenes no se mostraban correctamente en la lista
- No había gestión de archivos persistente

## Solución Implementada

### 1. Nuevo Servicio de Archivos (`FileService`)
Se creó un servicio especializado para manejar archivos e imágenes:

**Ubicación**: `src/services/FileService.ts`

**Funcionalidades principales**:
- Crea una carpeta específica para imágenes de la app
- Guarda imágenes de manera permanente
- Genera nombres únicos para evitar conflictos
- Gestiona la eliminación segura de archivos
- Proporciona métodos para verificar existencia y obtener información

### 2. Estructura de Carpetas
```
Dispositivo/
├── DocumentDirectory/ (iOS) o ExternalDirectory/ (Android)
    └── images/
        ├── IMG_1234567890_abc123.jpg
        ├── IMG_1234567891_def456.jpg
        └── ...
```

### 3. Flujo de Trabajo Mejorado

#### Captura de Imagen:
1. Usuario selecciona cámara o galería
2. Image picker proporciona URI temporal
3. `FileService.saveImage()` copia la imagen a carpeta permanente
4. Se genera nombre único (ej: `IMG_1234567890_abc123.jpg`)
5. Solo el nombre del archivo se guarda en el formulario

#### Visualización:
1. Componente recibe nombre del archivo del formulario
2. `FileService.getImagePath()` construye ruta completa
3. Se verifica existencia con `FileService.imageExists()`
4. Se muestra imagen usando `file://` URI

#### Eliminación:
1. Usuario confirma eliminación
2. `FileService.deleteImage()` elimina archivo físico
3. Se limpia el valor del formulario

### 4. Beneficios

#### Persistencia:
- Las imágenes se mantienen después de cerrar la app
- No se pierden al limpiar cache temporal
- Almacenamiento en directorio específico de la app

#### Eficiencia:
- Solo se almacena el nombre del archivo en BD
- Gestión automática de nombres únicos
- Verificación de existencia antes de mostrar

#### Mantenimiento:
- API para limpiar imágenes huérfanas
- Estadísticas de uso de espacio
- Gestión centralizada de archivos

### 5. Uso en Formularios

```typescript
// Valor guardado en formulario (solo nombre)
formValues[fieldID] = "IMG_1234567890_abc123.jpg"

// Ruta completa para mostrar
const fullPath = FileService.getImagePath(fileName);
const imageUri = `file://${fullPath}`;
```

### 6. Inicialización

El servicio se inicializa automáticamente en `App.tsx`:

```typescript
useEffect(() => {
  const initializeServices = async () => {
    await FileService.initialize();
    console.log('✅ FileService inicializado');
  };
  initializeServices();
}, []);
```

### 7. Características Adicionales

#### Compatibilidad:
- Soporta imágenes legacy (rutas completas)
- Extrae automáticamente nombre de archivo de rutas completas
- Funciona en iOS y Android

#### Seguridad:
- Verificación de existencia antes de operaciones
- Manejo de errores robusto
- Logs detallados para debugging

#### Limpieza:
- Método `cleanupOrphanedImages()` para eliminar archivos no utilizados
- Estadísticas de uso con `getTotalImageSize()`
- Lista de todas las imágenes con `getAllImages()`

## Dependencias Añadidas

```json
{
  "dependencies": {
    "react-native-fs": "^2.20.0"
  },
  "devDependencies": {
    "@types/react-native-fs": "^2.20.0"
  }
}
```

## Migración de Datos Legacy

El componente detecta automáticamente si el valor es una ruta completa (legacy) y extrae solo el nombre del archivo:

```typescript
let fileName = value;
if (value.includes('/')) {
  fileName = value.split('/').pop() || value;
}
```

## Resultado Final

- ✅ Las imágenes se guardan permanentemente
- ✅ Se muestran correctamente en la lista
- ✅ Gestión eficiente de archivos
- ✅ Compatibilidad con datos existentes
- ✅ API completa para mantenimiento 