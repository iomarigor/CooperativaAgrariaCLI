# Componente PhotoInput

## Descripción

El componente `PhotoInput` permite a los usuarios capturar fotos desde la cámara o seleccionar imágenes de la galería del dispositivo. Este componente funciona tanto en formularios como en tablas.

## Uso

### Configuración en formularios

Para usar el componente en un formulario, configure el campo con `dataType: "Fhoto"` o `dataType: "Photo"`:

```json
{
  "formFieldID": "foto_usuario",
  "description": "Foto del usuario",
  "dataType": "Fhoto",
  "dataDef": "",
  "requiered": true,
  "when": "",
  "valid": "",
  "orden": 5
}
```

### Configuración en tablas

Para usar el componente en una tabla, configure la columna con `dataType: "Fhoto"`:

```json
{
  "fieldRef": "foto_producto",
  "description": "Foto del producto",
  "dataType": "Fhoto",
  "requiered": false,
  "orden": 3
}
```

## Funcionalidades

### 1. Estado inicial
- Muestra un botón con ícono de cámara y texto "Agregar foto"
- Borde punteado para indicar que es un área de carga
- Texto informativo "Toca para abrir cámara o galería"

### 2. Selección de origen
Al tocar el botón, se abre un modal con dos opciones:
- **Tomar foto**: Abre la cámara del dispositivo
- **Elegir de galería**: Abre la galería de imágenes

### 3. Imagen seleccionada
Una vez seleccionada la imagen:
- Se muestra la imagen en un contenedor de 200px de altura
- Dos botones en la parte inferior:
  - **Cambiar**: Permite seleccionar otra imagen
  - **Eliminar**: Elimina la imagen actual

### 4. Validación
- Soporte para campos requeridos
- Muestra mensajes de error si es necesario
- Integración con el sistema de validación del formulario

## Permisos

### Android
Los siguientes permisos se agregan automáticamente al `AndroidManifest.xml`:
- `android.permission.CAMERA`
- `android.permission.READ_EXTERNAL_STORAGE`
- `android.permission.WRITE_EXTERNAL_STORAGE`
- `android.permission.READ_MEDIA_IMAGES`

### iOS
Los siguientes permisos se agregan automáticamente al `Info.plist`:
- `NSCameraUsageDescription`
- `NSPhotoLibraryUsageDescription`

## Configuración técnica

### Propiedades opcionales
- `maxWidth`: Ancho máximo de la imagen (default: 800px)
- `maxHeight`: Alto máximo de la imagen (default: 600px)
- `quality`: Calidad de la imagen (default: 0.8)

### Ejemplo con propiedades personalizadas
```tsx
<PhotoInput
  field={field}
  value={value}
  onChange={onChange}
  error={error}
  maxWidth={1024}
  maxHeight={768}
  quality={0.9}
/>
```

## Valor devuelto

El componente devuelve la URI de la imagen seleccionada como string. Este valor se puede usar para:
- Mostrar la imagen en otros componentes
- Subir la imagen a un servidor
- Almacenar la referencia en la base de datos

## Consideraciones

1. **Almacenamiento**: Las imágenes se almacenan localmente en el dispositivo
2. **Rendimiento**: Las imágenes se redimensionan automáticamente según las propiedades configuradas
3. **Formatos**: Soporta los formatos de imagen estándar (JPEG, PNG, etc.)
4. **Compatibilidad**: Funciona en iOS y Android

## Solución de problemas

### Error de permisos
Si aparece un error de permisos:
1. Verificar que los permisos estén configurados correctamente
2. Reiniciar la aplicación
3. En desarrollo, limpiar el cache de React Native

### Imagen no se muestra
1. Verificar que la URI sea válida
2. Comprobar que la imagen existe en el dispositivo
3. Verificar los permisos de lectura de almacenamiento

### Calidad de imagen
Para ajustar la calidad:
- Usar `quality` entre 0.1 y 1.0
- Reducir `maxWidth` y `maxHeight` para archivos más pequeños
- Considerar el balance entre calidad y tamaño de archivo 