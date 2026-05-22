# Componente de Fecha (DateInput)

## Descripción
El componente `DateInput` permite a los usuarios seleccionar fechas de manera intuitiva usando el date picker nativo del dispositivo.

## Características

### ✅ Funcionalidades Implementadas
- **Selección de fecha**: Permite seleccionar fecha usando el date picker nativo
- **Formato de guardado**: Guarda las fechas en formato `YYYY-MM-DD`
- **Formato de visualización**: Muestra las fechas en formato `DD/MM/YYYY` para mejor legibilidad
- **Validación**: Soporte para campos requeridos
- **Compatibilidad**: Funciona en iOS y Android
- **Límites de fecha**: Fecha mínima (1900-01-01) y máxima (fecha actual)

### 📱 Comportamiento por Plataforma

#### Android
- El date picker se muestra como un modal nativo
- Al seleccionar una fecha, se cierra automáticamente
- No requiere botones de confirmar/cancelar

#### iOS
- El date picker se muestra como un modal con spinner
- Incluye botones "Cancelar" y "Confirmar"
- Permite cancelar la selección

### 🎯 Uso en Formularios

El componente se activa automáticamente cuando un campo tiene:
```json
{
  "dataType": "Date",
  "dataDef": null  // Para solo fecha
}
```

O para fecha y hora:
```json
{
  "dataType": "Date", 
  "dataDef": "Time"  // Para fecha y hora
}
```

### 📊 Formato de Datos

#### Guardado Interno
- **Formato**: `YYYY-MM-DD` (ej: "2024-01-15")
- **Tipo**: String
- **Ejemplo**: "2024-01-15"

#### Visualización
- **Formato**: `DD/MM/YYYY` (ej: "15/01/2024")
- **Ejemplo**: "15/01/2024"

### 🔧 Configuración

#### Dependencias Instaladas
```json
{
  "@react-native-community/datetimepicker": "^x.x.x"
}
```

#### Importación
```typescript
import { DateInput } from '../components/form';
```

### 🚀 Ejemplo de Uso

```typescript
<DateInput
  field={{
    formFieldID: "fecha_nacimiento",
    description: "Fecha de Nacimiento",
    dataType: "Date",
    requiered: true
  }}
  value={formValues.fecha_nacimiento}
  onChange={(value) => handleFieldChange("fecha_nacimiento", value)}
  error={errors.find(e => e.fieldID === "fecha_nacimiento")?.message}
/>
```

### 🎨 Estilos

El componente utiliza los estilos comunes definidos en `common/styles.ts`:
- `inputContainer`: Contenedor principal
- `label`: Etiqueta del campo
- `button`: Botón de selección
- `inputError`: Estado de error
- `errorText`: Texto de error

### 🔍 Debug

Para verificar que el componente funciona correctamente:
1. Abrir un formulario con campos de tipo "Date"
2. Tocar el campo de fecha
3. Seleccionar una fecha
4. Verificar que se guarda en formato YYYY-MM-DD
5. Verificar que se muestra en formato DD/MM/YYYY

### 📝 Notas Técnicas

- El componente maneja automáticamente la conversión entre formatos
- Soporta fechas desde 1900 hasta la fecha actual
- Maneja errores de parsing de fechas inválidas
- Es compatible con el sistema de validación del formulario 