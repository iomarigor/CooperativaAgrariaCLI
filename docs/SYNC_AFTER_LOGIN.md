# Sincronización Automática Después del Login

## Descripción
Sistema de sincronización automática que se ejecuta después de un login exitoso en modo conectado, actualizando todos los datos de configuración desde el servidor.

## Funcionalidad

### ✅ Sincronización Automática
- **Cuándo se ejecuta**: Después de un login exitoso en modo conectado
- **Qué se sincroniza**: Módulos, formularios, personas y subtablas
- **Preservación de datos**: Los formularios respondidos se mantienen intactos

### ✅ Limpieza de Datos
- **Antes de sincronizar**: Se eliminan todos los datos de configuración obsoletos
- **Tablas limpiadas**: `forms`, `form_fields`, `persons`, `sub_tables`, `sync_metadata`
- **Datos preservados**: `FormRes`, `FormResDetail` (formularios respondidos)

## Proceso de Sincronización

### 1. Limpieza Inicial
```typescript
// Limpiar datos de configuración existentes
const clearResult = await dbService.clearConfigurationData();
```

### 2. Sincronización de Módulos
```typescript
// Obtener módulos desde el servidor
const formsResponse = await ApiService.getForms();
// Guardar en BD local
await dbService.saveFormModules(formsData);
```

### 3. Sincronización de Campos
```typescript
// Para cada módulo, obtener sus campos
for (const form of formsData) {
  const fieldsResponse = await ApiService.getFormFields(form.formID);
  await dbService.saveFormFields(form.formID, formFields);
}
```

### 4. Sincronización de Personas
```typescript
// Obtener personas desde el servidor
const personsResponse = await ApiService.getPersons();
// Guardar en BD local
await dbService.savePersons(personsData);
```

### 5. Sincronización de Subtablas
```typescript
// Obtener subtablas desde el servidor
const subTablesResponse = await ApiService.getSubTables();
// Guardar en BD local
await dbService.saveSubTables(subTablesData);
```

## Implementación

### LoginScreen
- **Función**: `syncDataAfterLogin()`
- **Ejecución**: Después del login exitoso en modo conectado
- **Logs detallados**: Resumen completo de la sincronización

### MainScreen
- **Función**: `syncAllData()`
- **Ejecución**: Al presionar el botón de refresh
- **Actualización de UI**: Estado de sincronización en tiempo real

## Manejo de Errores

### ✅ Robustez
- **Errores individuales**: Cada paso de sincronización maneja errores independientemente
- **Continuidad**: Si falla un paso, continúa con los siguientes
- **Resumen**: Muestra qué sincronizaciones fueron exitosas

### ✅ Fallback
- **Datos locales**: Si falla la sincronización, usa datos locales
- **Modo offline**: No ejecuta sincronización en modo desconectado
- **Logs detallados**: Información completa para debugging

## Logs de Sincronización

### Ejemplo de Salida
```
=== SINCRONIZANDO DATOS DESPUÉS DEL LOGIN ===
0. Limpiando datos de configuración...
✅ Datos de configuración eliminados (formularios respondidos preservados)
1. Sincronizando módulos...
✅ Módulos obtenidos: 5
✅ Módulos guardados en BD local
2. Sincronizando campos de formularios...
   Formulario 1: 15 campos
   Formulario 2: 12 campos
✅ Campos sincronizados: 27 total en 2 formularios
3. Sincronizando personas...
✅ Personas obtenidas: 150
✅ Personas guardadas en BD local
4. Sincronizando subtablas...
✅ Subtablas obtenidas: 8
✅ Subtablas guardadas en BD local
=== RESUMEN DE SINCRONIZACIÓN ===
Módulos: ✅
Campos: ✅
Personas: ✅
Subtablas: ✅
Total: 4/4 sincronizaciones exitosas
===================================
```

## Configuración

### Condiciones de Ejecución
- **Modo conectado**: `connectedMode = true`
- **Sesión online**: `session.isOnline = true`
- **Login exitoso**: Credenciales válidas

### Datos Sincronizados
- **Módulos/Formularios**: Estructura principal de la aplicación
- **Campos de formularios**: Configuración de cada formulario
- **Personas**: Lista de usuarios/personas del sistema
- **Subtablas**: Datos de referencia y catálogos

## Beneficios

### ✅ Actualización Automática
- **Datos frescos**: Siempre los datos más recientes del servidor
- **Sin intervención**: Se ejecuta automáticamente después del login
- **Consistencia**: Garantiza que todos los datos estén sincronizados

### ✅ Preservación de Datos
- **Formularios respondidos**: No se pierden las respuestas guardadas
- **Datos locales**: Se mantienen en modo offline
- **Integridad**: Transacciones SQLite para garantizar consistencia

### ✅ Experiencia de Usuario
- **Feedback visual**: Indicadores de sincronización en tiempo real
- **Manejo de errores**: Mensajes claros sobre el estado
- **Rendimiento**: Sincronización eficiente y no bloqueante 