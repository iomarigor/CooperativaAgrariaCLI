# Gestión de Respuestas de Formularios

## Descripción
Sistema completo para visualizar, editar y eliminar respuestas de formularios existentes.

## Funcionalidades Implementadas

### ✅ **Pantalla de Detalles del Módulo**
- **Botón "Ver Respuestas"**: Nuevo botón al lado del botón "Acceder"
- **Navegación**: Abre la pantalla de respuestas del formulario específico
- **Diseño**: Botones en fila con colores diferenciados

### ✅ **Pantalla de Respuestas (FormResponsesScreen)**
- **Lista de Respuestas**: Muestra todas las respuestas del formulario
- **Ordenamiento**: Por fecha de creación (más reciente primero)
- **Información Mostrada**:
  - `idFormRes`: ID único de la respuesta
  - `Descripcion`: Descripción de la respuesta
  - `FechaCreacion`: Fecha y hora de creación
- **Acciones por Respuesta**:
  - ✏️ **Editar**: Abre pantalla de edición
  - 🗑️ **Eliminar**: Elimina la respuesta con confirmación

### ✅ **Pantalla de Edición (EditFormResponseScreen)**
- **Carga de Datos**: Carga los campos del formulario y valores existentes
- **Mapeo de Valores**: Convierte valores de BD a tipos apropiados
- **Validación**: Misma validación que formulario original
- **Actualización**: Actualiza solo los detalles, mantiene el FormRes

## Flujo de Navegación

```
ModuleDetailScreen
    ↓ (Botón "Ver Respuestas")
FormResponsesScreen
    ↓ (Botón ✏️ Editar)
EditFormResponseScreen
    ↓ (Botón "Actualizar")
FormResponsesScreen (actualizada)
```

## Estructura de Datos

### FormResponsesScreen
```typescript
interface FormResponse {
  idFormRes: number;
  FormID: number;
  IDProyecto: number;
  Descripcion: string;
  FechaCreacion: string;
  FormDescription?: string;
}
```

### EditFormResponseScreen
```typescript
interface FormResDetail {
  id?: number;
  idFormRes: number;
  FormID: number;
  FormFieldID: string;
  Value?: string;
  FechaCreacion?: string;
}
```

## Conversión de Tipos en Edición

### Carga de Valores (DB → Formulario)
```typescript
switch (field.dataType) {
  case 'Table':
    value = JSON.parse(detail.Value || '[]');
    break;
  case 'Bool':
    value = detail.Value === 'true';
    break;
  case 'Num':
    value = parseFloat(detail.Value) || 0;
    break;
  case 'Date':
    value = detail.Value; // Mantiene YYYY-MM-DD
    break;
  default:
    value = detail.Value; // String
    break;
}
```

### Guardado de Valores (Formulario → DB)
```typescript
switch (field.dataType) {
  case 'Table':
    stringValue = JSON.stringify(value);
    break;
  case 'Bool':
    stringValue = value ? 'true' : 'false';
    break;
  case 'Date':
    stringValue = String(value); // YYYY-MM-DD
    break;
  default:
    stringValue = String(value);
    break;
}
```

## Operaciones de Base de Datos

### Consultar Respuestas
```sql
SELECT 
  fr.idFormRes,
  fr.FormID,
  fr.IDProyecto,
  fr.Descripcion,
  fr.FechaCreacion,
  f.description as FormDescription
FROM FormRes fr
LEFT JOIN forms f ON fr.FormID = f.formID
WHERE fr.FormID = ?
ORDER BY fr.FechaCreacion DESC
```

### Consultar Detalles de Respuesta
```sql
SELECT 
  frd.id,
  frd.idFormRes,
  frd.FormID,
  frd.FormFieldID,
  frd.Value,
  frd.FechaCreacion,
  ff.description as FieldDescription,
  ff.dataType as FieldDataType
FROM FormResDetail frd
LEFT JOIN form_fields ff ON frd.FormFieldID = ff.formFieldID 
  AND frd.FormID = ff.formID
WHERE frd.idFormRes = ?
ORDER BY ff.orden ASC
```

### Actualizar Respuesta
```sql
-- 1. Eliminar detalles existentes
DELETE FROM FormResDetail WHERE idFormRes = ?

-- 2. Insertar nuevos detalles
INSERT INTO FormResDetail (idFormRes, FormID, FormFieldID, Value) 
VALUES (?, ?, ?, ?)
```

### Eliminar Respuesta
```sql
-- 1. Eliminar detalles (por foreign key)
DELETE FROM FormResDetail WHERE idFormRes = ?

-- 2. Eliminar respuesta principal
DELETE FROM FormRes WHERE idFormRes = ?
```

## Características de UI/UX

### 📱 **Diseño Responsivo**
- Botones de acción con iconos intuitivos
- Estados de carga con indicadores
- Mensajes de confirmación y error

### 🎨 **Estilos Consistentes**
- Colores del tema de la aplicación
- Sombras y elevación para profundidad
- Bordes redondeados y espaciado uniforme

### 📊 **Información Contextual**
- Contador de respuestas encontradas
- Estado vacío con mensaje explicativo
- Fechas formateadas en español

### 🔄 **Actualización en Tiempo Real**
- Recarga automática después de eliminar
- Navegación fluida entre pantallas
- Preservación del estado de navegación

## Manejo de Errores

### ✅ **Validación de Datos**
- Verificación de campos requeridos
- Validación de tipos de datos
- Manejo de valores nulos/vacíos

### 🛡️ **Operaciones Seguras**
- Confirmación antes de eliminar
- Rollback en caso de error
- Mensajes de error descriptivos

### 🔍 **Debugging**
- Logs detallados de operaciones
- Información de errores en consola
- Estados de carga visibles

## Ejemplo de Uso

### 1. Acceder a Respuestas
```typescript
// Desde ModuleDetailScreen
navigation.navigate('FormResponsesScreen', {
  formID: 1,
  title: 'Monitoreo Agronómico'
});
```

### 2. Editar Respuesta
```typescript
// Desde FormResponsesScreen
navigation.navigate('EditFormResponseScreen', {
  formID: 1,
  idFormRes: 5,
  title: 'Editar Respuesta #5'
});
```

### 3. Eliminar Respuesta
```typescript
// Confirmación automática
Alert.alert(
  'Eliminar Respuesta',
  '¿Está seguro que desea eliminar esta respuesta?',
  [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: deleteFunction }
  ]
);
```

## Notas Técnicas

1. **Transacciones**: Se usan para operaciones de eliminación
2. **Foreign Keys**: Se respetan las relaciones entre tablas
3. **Conversión de Tipos**: Automática según dataType del campo
4. **Navegación**: Mantiene el historial de navegación
5. **Estados**: Loading, error y éxito manejados apropiadamente

## Beneficios

- ✅ **Gestión Completa**: Ver, editar y eliminar respuestas
- ✅ **Experiencia Intuitiva**: Navegación clara y acciones obvias
- ✅ **Datos Seguros**: Validación y confirmaciones
- ✅ **Rendimiento**: Carga eficiente y actualizaciones optimizadas
- ✅ **Mantenibilidad**: Código modular y bien documentado 