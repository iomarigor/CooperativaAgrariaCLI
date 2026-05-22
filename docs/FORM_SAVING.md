# Sistema de Guardado de Formularios

## Descripción
Sistema completo para guardar formularios respondidos en la base de datos local SQLite.

## Estructura de Base de Datos

### Tabla FormRes
```sql
CREATE TABLE FormRes (
  idFormRes INTEGER PRIMARY KEY AUTOINCREMENT,
  FormID INTEGER NOT NULL,
  IDProyecto INTEGER NOT NULL DEFAULT 1,
  Descripcion TEXT,
  FechaCreacion DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (FormID) REFERENCES forms(formID)
);
```

### Tabla FormResDetail
```sql
CREATE TABLE FormResDetail (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  idFormRes INTEGER NOT NULL,
  FormID INTEGER NOT NULL,
  FormFieldID TEXT NOT NULL,
  Value TEXT,
  FechaCreacion DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (idFormRes) REFERENCES FormRes(idFormRes),
  FOREIGN KEY (FormID) REFERENCES forms(formID)
);
```

## Tipos de Datos

### FormRes
```typescript
interface FormRes {
  idFormRes?: number;
  FormID: number;
  IDProyecto: number;
  Descripcion?: string;
  FechaCreacion?: string;
}
```

### FormResDetail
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

### FormResponse
```typescript
interface FormResponse {
  formRes: FormRes;
  details: FormResDetail[];
}
```

## Funcionalidades Implementadas

### ✅ Guardado de Formularios
- **Transacciones**: Uso de transacciones SQLite para garantizar integridad
- **Validación**: Validación de campos requeridos antes del guardado
- **Conversión de Tipos**: Conversión automática de valores a string
- **Manejo de Errores**: Manejo robusto de errores con rollback

### ✅ Conversión de Valores por Tipo

#### Text, Cmt, Ent
```typescript
stringValue = String(value);
```

#### Num (Números)
```typescript
stringValue = String(value);
```

#### Bool (Booleanos)
```typescript
stringValue = value ? 'true' : 'false';
```

#### Date (Fechas)
```typescript
stringValue = String(value); // Ya en formato YYYY-MM-DD
```

#### Table (Tablas)
```typescript
stringValue = Array.isArray(value) ? JSON.stringify(value) : String(value);
```

### ✅ Métodos de Base de Datos

#### saveFormResponse()
```typescript
public async saveFormResponse(formResponse: FormResponse): Promise<DatabaseResult>
```
- Guarda un formulario respondido completo
- Usa transacciones para garantizar integridad
- Retorna el ID del formulario guardado

#### getFormResponses()
```typescript
public async getFormResponses(): Promise<DatabaseResult>
```
- Obtiene todos los formularios respondidos
- Incluye información del formulario original

#### getFormResponseDetails()
```typescript
public async getFormResponseDetails(idFormRes: number): Promise<DatabaseResult>
```
- Obtiene los detalles de un formulario respondido específico
- Incluye información de los campos

#### getFormResponseComplete()
```typescript
public async getFormResponseComplete(idFormRes: number): Promise<DatabaseResult>
```
- Obtiene un formulario respondido completo con todos sus detalles

## Flujo de Guardado

### 1. Validación
```typescript
if (!validateForm()) {
  Alert.alert('Formulario incompleto', 'Por favor complete todos los campos requeridos');
  return;
}
```

### 2. Preparación de Datos
```typescript
// Crear FormRes
const formRes = {
  FormID: formID,
  IDProyecto: 1, // Siempre será 1
  Descripcion: `Formulario ${formID} - ${new Date().toLocaleDateString()}`
};

// Crear FormResDetail
const details = formFields.map(field => {
  // Convertir valor según tipo de campo
  return {
    FormID: formID,
    FormFieldID: field.formFieldID,
    Value: convertValueToString(value, field.dataType)
  };
});
```

### 3. Guardado en Base de Datos
```typescript
const result = await dbService.saveFormResponse(formResponse);
if (result.success) {
  console.log('ID del formulario:', result.data?.idFormRes);
}
```

## Ejemplo de Uso

### Guardar Formulario
```typescript
const formResponse: FormResponse = {
  formRes: {
    FormID: 1,
    IDProyecto: 1,
    Descripcion: "Formulario de prueba"
  },
  details: [
    {
      idFormRes: 0, // Se asignará automáticamente
      FormID: 1,
      FormFieldID: "nombre",
      Value: "Juan Pérez"
    },
    {
      idFormRes: 0,
      FormID: 1,
      FormFieldID: "fecha_nacimiento",
      Value: "1990-05-15"
    }
  ]
};

const result = await dbService.saveFormResponse(formResponse);
```

### Consultar Formularios Guardados
```typescript
// Obtener todos los formularios respondidos
const responses = await dbService.getFormResponses();

// Obtener un formulario específico con detalles
const completeForm = await dbService.getFormResponseComplete(1);
```

## Características Técnicas

### 🔒 Transacciones
- Uso de `BEGIN TRANSACTION` y `COMMIT`
- Rollback automático en caso de error
- Garantiza integridad de datos

### 📊 Logging
- Logs detallados del proceso de guardado
- Información de campos y valores
- Debugging de errores

### 🎯 Validación
- Validación de campos requeridos
- Validación de tipos de datos
- Manejo de valores nulos/vacíos

### 🔄 Conversión de Tipos
- Conversión automática según `dataType`
- Manejo especial para tablas (JSON)
- Preservación de formato de fechas

## Debugging

### Verificar Formularios Guardados
```sql
-- Ver todos los formularios respondidos
SELECT * FROM FormRes ORDER BY FechaCreacion DESC;

-- Ver detalles de un formulario específico
SELECT * FROM FormResDetail WHERE idFormRes = 1;

-- Ver formulario completo con detalles
SELECT 
  fr.*,
  frd.FormFieldID,
  frd.Value,
  ff.description as FieldDescription
FROM FormRes fr
LEFT JOIN FormResDetail frd ON fr.idFormRes = frd.idFormRes
LEFT JOIN form_fields ff ON frd.FormFieldID = ff.formFieldID
WHERE fr.idFormRes = 1;
```

### Logs de Debug
```typescript
console.log('=== GUARDANDO FORMULARIO ===');
console.log('FormRes:', formRes);
console.log('Details count:', details.length);
console.log('Details:', details);
```

## Notas Importantes

1. **IDProyecto**: Siempre se establece en 1 como solicitaste
2. **Transacciones**: Se usan para garantizar que todos los datos se guarden o ninguno
3. **Conversión de Tablas**: Los datos de tablas se convierten a JSON string
4. **Fechas**: Se mantienen en formato YYYY-MM-DD
5. **Booleanos**: Se convierten a "true"/"false" como strings 