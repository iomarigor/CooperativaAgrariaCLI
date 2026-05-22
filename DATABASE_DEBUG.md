# Database Debugging Tools

Esta aplicación incluye herramientas avanzadas de debugging para inspeccionar tanto la base de datos SQLite como el almacenamiento de configuraciones AsyncStorage.

## Funciones Disponibles en Consola

### Base de Datos SQLite

**`dbStats()`** - Mostrar estadísticas de la base de datos
- Número total de formularios
- Estadísticas por proyectos y períodos
- Estado de sincronización

**`dbForms()`** - Mostrar todos los formularios guardados
- Lista completa con detalles de cada formulario
- Incluye ID, descripción, proyecto, período y estado de sync

**`dbClear()`** - Limpiar todos los datos de BD
- Elimina todas las tablas y datos
- Reinicia la base de datos completamente

**`dbClearFields()`** - Limpiar solo campos de formularios
- Elimina solo los campos de formularios de la BD
- Útil para forzar re-sincronización tras correcciones de dataDef
- Mantiene los formularios y otros datos intactos

**`dbTest()`** - Insertar datos de prueba
- Agrega formularios de ejemplo para testing
- Diferentes tipos: Talleres, Asistencia Técnica, Inspecciones, etc.

### Almacenamiento AsyncStorage

**`dbStorage()`** - Inspeccionar configuraciones guardadas
- URL del servidor
- Tamaño de fuente
- Configuración de recordar usuario
- Modo conectado/desconectado
- Usuario recordado
- Estado de sesión actual

**`dbClearStorage()`** - Limpiar configuraciones y sesión
- Elimina todas las configuraciones de la app
- Cierra la sesión actual
- Útil para reset completo de configuraciones

### Sesión y Diagnóstico

**`dbSession()`** - Inspeccionar sesión del usuario
- Información del usuario logueado
- Estado online/offline
- Tiempos de login y expiración
- Datos del servidor

**`dbQuick()`** - Log rápido de formularios
- Resumen condensado de los formularios en BD
- Perfecto para verificaciones rápidas

**`dbDiag()`** - Diagnóstico completo
- Ejecuta todas las inspecciones
- Reporte completo del estado del sistema
- Base de datos + AsyncStorage + Sesión

## Problemas de Persistencia Resueltos

### Problema Original
Los datos de configuración (URL del servidor, tamaño de fuente, usuario recordado, modo conectado) se perdían al cerrar y reabrir la aplicación.

### Causa
El `StorageService` usaba `MemoryStorage` (almacenamiento en memoria) en lugar de `AsyncStorage` persistente.

### Solución Implementada
1. **Reemplazado MemoryStorage con AsyncStorage**: Cambio de almacenamiento temporal a persistente
2. **Instalado @react-native-async-storage/async-storage**: Paquete oficial para persistencia
3. **Agregadas funciones de debug**: Para verificar que la persistencia funcione correctamente
4. **Mejorados logs de carga**: Para diagnosticar problemas de configuración

### Datos que Ahora Persisten
- ✅ URL del servidor API
- ✅ Tamaño de fuente
- ✅ Usuario recordado (si está activado)
- ✅ Contraseña cifrada (para modo offline)
- ✅ Configuración "recordar usuario"
- ✅ Modo conectado/desconectado
- ✅ Sesión del usuario
- ✅ Formularios en base de datos SQLite

## Uso de las Herramientas

### Durante Desarrollo
```javascript
// En la consola del desarrollador
dbStorage()  // Ver configuraciones actuales
dbSession()  // Ver sesión actual
dbForms()    // Ver formularios cargados
```

### Para Debugging de Persistencia
```javascript
// Cambiar configuraciones en la app, luego:
dbStorage()  // Verificar que se guardaron

// Cerrar y reabrir la app, luego:
dbStorage()  // Verificar que persisten
```

### Para Reset Completo
```javascript
dbClearStorage()  // Limpiar configuraciones
dbClear()         // Limpiar formularios
// Reiniciar la app
```

## Verificación de Funcionamiento

1. **Cambiar configuraciones** en LoginScreen (URL, fuente, switches)
2. **Cerrar la aplicación** completamente
3. **Reabrir la aplicación**
4. **Verificar** que las configuraciones se mantienen
5. **Usar `dbStorage()`** para confirmar datos persistentes

Las herramientas de debug están disponibles solo en modo desarrollo (`__DEV__` = true). 