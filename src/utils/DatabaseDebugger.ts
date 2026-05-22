import { dbService } from '../services/DatabaseService';
import { StorageService } from '../storage/StorageService';

export class DatabaseDebugger {
  /**
   * Mostrar estadísticas completas de la base de datos
   */
  static async showDatabaseStats(): Promise<void> {
    try {
      console.log('\n=== ESTADÍSTICAS DE BASE DE DATOS ===');
      
      const statsResult = await dbService.getTableStats();
      if (statsResult.success) {
        const stats = statsResult.data;
        console.log('📊 Estadísticas generales:');
        console.log(`   - Formularios: ${stats.forms} registros`);
        console.log(`   - Metadatos de sync: ${stats.sync_metadata} registros`);
        console.log(`   - Tamaño de BD: ${stats.database_size_kb} KB (${stats.database_size_bytes} bytes)`);
      } else {
        console.error('❌ Error obteniendo estadísticas:', statsResult.error);
      }

      const syncResult = await dbService.getSyncInfo();
      if (syncResult.success && syncResult.data.length > 0) {
        console.log('\n🔄 Información de sincronización:');
        syncResult.data.forEach((sync: any) => {
          console.log(`   - ${sync.table_name}: ${sync.record_count} registros, última sync: ${sync.last_sync}`);
        });
      }

      console.log('=== FIN ESTADÍSTICAS ===\n');
    } catch (error) {
      console.error('❌ Error en showDatabaseStats:', error);
    }
  }

  /**
   * Mostrar todos los formularios en la consola
   */
  static async showAllForms(): Promise<void> {
    try {
      console.log('\n=== FORMULARIOS EN BASE DE DATOS ===');
      
      const result = await dbService.getFormModules();
      if (result.success && result.data) {
        const forms = result.data;
        console.log(`📋 Total de formularios: ${forms.length}`);
        
        forms.forEach((form: any, index: number) => {
          console.log(`\n${index + 1}. FormID: ${form.formID}`);
          console.log(`   Descripción: ${form.description}`);
          console.log(`   Proyecto: ${form.project} (ID: ${form.projectID})`);
          console.log(`   Período: ${form.period} (ID: ${form.periodID})`);
          console.log(`   Comentarios: ${form.comments || '(sin comentarios)'}`);
          if (form.lastUpdated) {
            console.log(`   Última actualización: ${form.lastUpdated}`);
          }
        });
      } else {
        console.log('📭 No hay formularios en la base de datos');
        if (result.error) {
          console.error('❌ Error:', result.error);
        }
      }
      
      console.log('=== FIN FORMULARIOS ===\n');
    } catch (error) {
      console.error('❌ Error en showAllForms:', error);
    }
  }

  /**
   * Buscar formulario por ID
   */
  static async showFormById(formID: number): Promise<void> {
    try {
      console.log(`\n=== FORMULARIO ID: ${formID} ===`);
      
      const result = await dbService.getFormModuleById(formID);
      if (result.success && result.data) {
        const form = result.data;
        console.log('📋 Detalles del formulario:');
        console.log(`   FormID: ${form.formID}`);
        console.log(`   Descripción: ${form.description}`);
        console.log(`   Proyecto: ${form.project} (ID: ${form.projectID})`);
        console.log(`   Período: ${form.period} (ID: ${form.periodID})`);
        console.log(`   Comentarios: ${form.comments || '(sin comentarios)'}`);
      } else {
        console.log(`📭 Formulario con ID ${formID} no encontrado`);
        if (result.error) {
          console.error('❌ Error:', result.error);
        }
      }
      
      console.log('=== FIN FORMULARIO ===\n');
    } catch (error) {
      console.error('❌ Error en showFormById:', error);
    }
  }

  /**
   * Ejecutar query personalizada y mostrar resultados
   */
  static async executeQuery(query: string, params: any[] = []): Promise<void> {
    try {
      console.log(`\n=== EJECUTANDO QUERY ===`);
      console.log(`SQL: ${query}`);
      if (params.length > 0) {
        console.log(`Parámetros: ${JSON.stringify(params)}`);
      }
      
      const result = await dbService.executeCustomQuery(query, params);
      if (result.success && result.data) {
        const queryResult = result.data;
        console.log('\n📊 Resultados:');
        console.log(`   Filas afectadas: ${queryResult.rowsAffected}`);
        if (queryResult.insertId) {
          console.log(`   ID insertado: ${queryResult.insertId}`);
        }
        
        if (queryResult.rows && queryResult.rows.length > 0) {
          console.log(`   Registros devueltos: ${queryResult.rows.length}`);
          queryResult.rows.forEach((row: any, index: number) => {
            console.log(`\n   Fila ${index + 1}:`);
            Object.keys(row).forEach(key => {
              console.log(`     ${key}: ${row[key]}`);
            });
          });
        } else {
          console.log('   No se devolvieron registros');
        }
      } else {
        console.error('❌ Error en query:', result.error);
      }
      
      console.log('=== FIN QUERY ===\n');
    } catch (error) {
      console.error('❌ Error en executeQuery:', error);
    }
  }

  /**
   * Limpiar todos los datos de la base de datos
   */
  static async clearAllData(): Promise<void> {
    try {
      console.log('\n=== LIMPIANDO BASE DE DATOS ===');
      
      const result = await dbService.clearAllData();
      if (result.success) {
        console.log('✅ Todos los datos han sido eliminados');
      } else {
        console.error('❌ Error limpiando datos:', result.error);
      }
      
      console.log('=== FIN LIMPIEZA ===\n');
    } catch (error) {
      console.error('❌ Error en clearAllData:', error);
    }
  }

  /**
   * Mostrar estructura de las tablas
   */
  static async showTableStructure(): Promise<void> {
    try {
      console.log('\n=== ESTRUCTURA DE TABLAS ===');
      
      // Obtener estructura de tabla forms
      const formsStructure = await dbService.executeCustomQuery(
        'PRAGMA table_info(forms)'
      );
      
      if (formsStructure.success && formsStructure.data?.rows) {
        console.log('\n📋 Tabla: forms');
        formsStructure.data.rows.forEach((column: any) => {
          console.log(`   ${column.name}: ${column.type} ${column.notnull ? 'NOT NULL' : ''} ${column.pk ? 'PRIMARY KEY' : ''}`);
        });
      }

      // Obtener estructura de tabla sync_metadata
      const syncStructure = await dbService.executeCustomQuery(
        'PRAGMA table_info(sync_metadata)'
      );
      
      if (syncStructure.success && syncStructure.data?.rows) {
        console.log('\n🔄 Tabla: sync_metadata');
        syncStructure.data.rows.forEach((column: any) => {
          console.log(`   ${column.name}: ${column.type} ${column.notnull ? 'NOT NULL' : ''} ${column.pk ? 'PRIMARY KEY' : ''}`);
        });
      }
      
      console.log('=== FIN ESTRUCTURA ===\n');
    } catch (error) {
      console.error('❌ Error en showTableStructure:', error);
    }
  }

  /**
   * Función helper para generar datos de prueba
   */
  static async insertTestData(): Promise<void> {
    try {
      console.log('\n=== INSERTANDO DATOS DE PRUEBA ===');
      
      const testForms = [
        {
          formID: 999,
          description: 'FORMULARIO DE PRUEBA',
          projectID: 999,
          periodID: 999,
          project: 'Proyecto de Prueba',
          period: 'Período de Prueba',
          comments: 'Datos insertados para testing'
        }
      ];

      const result = await dbService.saveFormModules(testForms);
      if (result.success) {
        console.log('✅ Datos de prueba insertados correctamente');
      } else {
        console.error('❌ Error insertando datos de prueba:', result.error);
      }
      
      console.log('=== FIN INSERCIÓN ===\n');
    } catch (error) {
      console.error('❌ Error en insertTestData:', error);
    }
  }

  /**
   * Función completa de diagnóstico
   */
  static async runFullDiagnostic(): Promise<void> {
    console.log('\n🔍 INICIANDO DIAGNÓSTICO COMPLETO DE BASE DE DATOS\n');
    
    await this.showDatabaseStats();
    await this.showTableStructure();
    await this.showAllForms();
    
    console.log('✅ DIAGNÓSTICO COMPLETO FINALIZADO\n');
  }

  /**
   * Función para logging rápido desde la consola del navegador o debugger
   */
  static async quickLog(): Promise<void> {
    const result = await dbService.getFormModules();
    console.log('📱 DB Quick Log:', {
      success: result.success,
      count: result.data?.length || 0,
      data: result.data || [],
      error: result.error || null
    });
  }

  /**
   * Inspeccionar la sesión del usuario
   */
  static async inspectSession(): Promise<void> {
    try {
      console.log('\n=== INSPECCIÓN DE SESIÓN ===');
      
      const session = await StorageService.getUserSession();
      if (session) {
        console.log('👤 Usuario:', session.user?.fullName || 'N/A');
        console.log('🌐 Online Mode:', session.isOnline);
        console.log('🔑 Token:', session.token?.substring(0, 20) + '...');
        console.log('⏰ Login Time:', new Date(session.loginTime).toLocaleString());
        console.log('⌛ Expires At:', new Date(session.expiresAt).toLocaleString());
        console.log('📊 Server Data:', session.serverData ? 'Present' : 'None');
        console.log('📱 Offline Mode:', session.offlineMode || false);
      } else {
        console.log('❌ No hay sesión activa');
      }
      
      console.log('=== FIN INSPECCIÓN ===\n');
    } catch (error) {
      console.error('❌ Error inspeccionando sesión:', error);
    }
  }

  /**
   * Inspeccionar todas las configuraciones guardadas
   */
  static async inspectStorage(): Promise<void> {
    try {
      console.log('\n=== INSPECCIÓN DE ALMACENAMIENTO ===');
      
      // Configuraciones de la app
      const settings = await StorageService.getAppSettings();
      console.log('⚙️ Configuraciones de la app:');
      console.log('   - Server URL:', settings.serverUrl);
      console.log('   - Font Size:', settings.fontSize);
      console.log('   - Remember User:', settings.rememberUser);
      console.log('   - Connected Mode:', settings.connectedMode);
      
      // Usuario recordado
      const rememberedUser = await StorageService.getRememberedUser();
      console.log('👤 Usuario recordado:', rememberedUser || 'Ninguno');
      
      // Sesión actual
      const session = await StorageService.getUserSession();
      console.log('🔐 Sesión activa:', session ? 'Sí' : 'No');
      if (session) {
        console.log('   - Usuario:', session.user?.fullName);
        console.log('   - Modo online:', session.isOnline);
      }
      
      console.log('=== FIN INSPECCIÓN ALMACENAMIENTO ===\n');
    } catch (error) {
      console.error('❌ Error inspeccionando almacenamiento:', error);
    }
  }

  /**
   * Limpiar todo el almacenamiento (configuraciones y sesión)
   */
  static async clearStorage(): Promise<void> {
    try {
      console.log('\n=== LIMPIANDO ALMACENAMIENTO ===');
      
      const clearResult = await StorageService.clear();
      if (clearResult) {
        console.log('✅ Almacenamiento limpiado correctamente');
      } else {
        console.log('❌ Error limpiando almacenamiento');
      }
      
      console.log('=== FIN LIMPIEZA ALMACENAMIENTO ===\n');
    } catch (error) {
      console.error('❌ Error limpiando almacenamiento:', error);
    }
  }

  /**
   * Probar sincronización de subtablas
   */
  static async testSubTablesSync(): Promise<void> {
    try {
      console.log('\n=== PRUEBA DE SINCRONIZACIÓN DE SUBTABLAS ===');
      
      // Importar ApiService dinámicamente para evitar dependencias circulares
      const { ApiService } = await import('../services/ApiService');
      
      console.log('🔄 Obteniendo subtablas desde el servidor...');
      const response = await ApiService.getSubTables();
      
      if (response.success && response.data?.estado && response.data.datos) {
        const subTablesData = response.data.datos;
        console.log(`✅ API devolvió ${subTablesData.length} subtablas`);
        
        // Mostrar detalles de cada subtabla
        subTablesData.forEach((table, index) => {
          console.log(`\n📋 Subtabla ${index + 1}: ${table.subTableID}`);
          console.log(`   Descripción: ${table.description}`);
          console.log(`   Parent: ${table.parent || 'N/A'}`);
          console.log(`   Valores: ${table.subTableValue.length} registros`);
          
          // Mostrar algunos valores de ejemplo
          table.subTableValue.slice(0, 3).forEach((value, vIndex) => {
            console.log(`     ${vIndex + 1}. ${value.description} (ID: ${value.recordID})`);
          });
          
          if (table.subTableValue.length > 3) {
            console.log(`     ... y ${table.subTableValue.length - 3} más`);
          }
        });
        
        // Guardar en base de datos
        console.log('\n💾 Guardando en base de datos local...');
        const saveResult = await dbService.saveSubTables(subTablesData);
        
        if (saveResult.success) {
          console.log('✅ Subtablas guardadas correctamente en BD local');
          console.log(`📊 Estadísticas: ${subTablesData.length} tablas, ${saveResult.data?.values || 0} valores totales`);
          
          // Verificar que se guardaron correctamente
          console.log('\n🔍 Verificando datos guardados...');
          const verifyResult = await dbService.getSubTables();
          
          if (verifyResult.success && verifyResult.data) {
            const savedTables = verifyResult.data as any[];
            console.log(`✅ Verificación exitosa: ${savedTables.length} subtablas recuperadas de BD`);
            
            // Mostrar estadísticas de BD
            const statsResult = await dbService.getTableStats();
            if (statsResult.success) {
              const stats = statsResult.data;
              console.log(`📊 Estadísticas de BD:`);
              console.log(`   - Subtablas: ${stats.sub_tables || 0}`);
              console.log(`   - Valores de subtablas: ${stats.sub_table_values || 0}`);
              console.log(`   - Valores por tabla:`, stats.sub_table_values_by_table || {});
            }
          } else {
            console.error('❌ Error verificando datos guardados:', verifyResult.error);
          }
        } else {
          console.error('❌ Error guardando subtablas:', saveResult.error);
        }
        
      } else {
        console.error('❌ Error obteniendo subtablas:', response.error);
      }
      
      console.log('=== FIN PRUEBA SUBTABLAS ===\n');
    } catch (error) {
      console.error('❌ Error en testSubTablesSync:', error);
    }
  }

  /**
   * Probar componentes de subtabla
   */
  static async testSubTableComponents(): Promise<void> {
    try {
      console.log('\n=== PRUEBA DE COMPONENTES SUBTABLA ===');
      
      // Obtener todas las subtablas
      const result = await dbService.getSubTables();
      
      if (result.success && result.data) {
        const subTables = result.data as any[];
        console.log(`📋 Total de subtablas disponibles: ${subTables.length}`);
        
        subTables.forEach((table, index) => {
          console.log(`\n${index + 1}. Subtabla: ${table.subTableID}`);
          console.log(`   Descripción: ${table.description}`);
          console.log(`   Parent: ${table.parent || 'N/A'}`);
          console.log(`   Valores: ${table.subTableValue.length} registros`);
          
          // Mostrar algunos valores de ejemplo
          table.subTableValue.slice(0, 3).forEach((value: any, vIndex: number) => {
            console.log(`     ${vIndex + 1}. ${value.description} (ID: ${value.recordID}, ParentID: ${value.parentID || 'null'})`);
          });
          
          if (table.subTableValue.length > 3) {
            console.log(`     ... y ${table.subTableValue.length - 3} más`);
          }
        });
        
        // Mostrar ejemplos de uso
        console.log('\n📝 EJEMPLOS DE USO:');
        console.log('1. Campo SubTb con dataDef="DISTRITOS": Selección única de distrito');
        console.log('2. Campo SubTbM con dataDef="CASERIOS": Selección múltiple de caseríos');
        console.log('3. Campo SubTb con dataDef="BASES": Selección única de base');
        console.log('4. Campo SubTbM con dataDef="ACTIVIDAD": Selección múltiple de actividades');
        
        // Mostrar relaciones parent-child
        console.log('\n🔗 RELACIONES PARENT-CHILD:');
        subTables.forEach((table: any) => {
          if (table.parent) {
            console.log(`   ${table.subTableID} → Parent: ${table.parent}`);
            const parentTable = subTables.find((t: any) => t.subTableID === table.parent);
            if (parentTable) {
              console.log(`     Ejemplo: Si se selecciona ${parentTable.description} ID=1, se mostrarán:`);
              const filteredValues = table.subTableValue.filter((v: any) => v.parentID === 1);
              filteredValues.forEach((value: any) => {
                console.log(`       - ${value.description} (ID: ${value.recordID})`);
              });
            }
          }
        });
        
      } else {
        console.error('❌ Error obteniendo subtablas:', result.error);
      }
      
      console.log('=== FIN PRUEBA COMPONENTES ===\n');
    } catch (error) {
      console.error('❌ Error en testSubTableComponents:', error);
    }
  }

  /**
   * Verificar nueva estructura de subtablas
   */
  static async verifySubTableStructure(): Promise<void> {
    try {
      console.log('\n=== VERIFICACIÓN DE ESTRUCTURA DE SUBTABLAS ===');
      
      // Verificar estructura de la tabla
      const tableStructure = await dbService.executeCustomQuery(
        'PRAGMA table_info(sub_tables)'
      );
      
      if (tableStructure.success && tableStructure.data?.rows) {
        console.log('📋 Estructura de tabla sub_tables:');
        tableStructure.data.rows.forEach((column: any) => {
          console.log(`   ${column.name}: ${column.type} ${column.notnull ? 'NOT NULL' : ''} ${column.pk ? 'PRIMARY KEY' : ''}`);
        });
      }

      // Obtener todas las subtablas
      const result = await dbService.getSubTables();
      
      if (result.success && result.data) {
        const subTables = result.data as any[];
        console.log(`\n📊 Total de subtablas: ${subTables.length}`);
        
        subTables.forEach((table, index) => {
          console.log(`\n${index + 1}. Subtabla: ${table.subTableID}`);
          console.log(`   Descripción: ${table.description}`);
          console.log(`   Parent: ${table.parent || 'N/A'}`);
          console.log(`   Valores: ${table.subTableValue.length} registros`);
          
          // Mostrar algunos valores de ejemplo
          table.subTableValue.slice(0, 3).forEach((value: any, vIndex: number) => {
            console.log(`     ${vIndex + 1}. ${value.description} (ID: ${value.recordID}, ParentID: ${value.parentID || 'null'})`);
          });
          
          if (table.subTableValue.length > 3) {
            console.log(`     ... y ${table.subTableValue.length - 3} más`);
          }
        });
        
        // Verificar que se pueden obtener subtablas específicas
        if (subTables.length > 0) {
          const testSubTable = subTables[0];
          console.log(`\n🧪 Probando getSubTableById para ${testSubTable.subTableID}...`);
          
          const specificResult = await dbService.getSubTableById(testSubTable.subTableID);
          if (specificResult.success) {
            console.log(`✅ Subtabla ${testSubTable.subTableID} obtenida correctamente`);
            console.log(`   Valores: ${specificResult.data.subTableValue.length}`);
          } else {
            console.error(`❌ Error obteniendo subtabla ${testSubTable.subTableID}:`, specificResult.error);
          }
        }
        
      } else {
        console.error('❌ Error obteniendo subtablas:', result.error);
      }
      
      console.log('=== FIN VERIFICACIÓN ===\n');
    } catch (error) {
      console.error('❌ Error en verifySubTableStructure:', error);
    }
  }

  /**
   * Diagnosticar problema de subtablas
   */
  static async diagnoseSubTableIssue(): Promise<void> {
    try {
      console.log('\n=== DIAGNÓSTICO DE PROBLEMA SUBTABLAS ===');
      
      // 1. Verificar si la tabla existe
      const tableExists = await dbService.executeCustomQuery(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='sub_tables'"
      );
      
      if (tableExists.success && tableExists.data?.rows.length > 0) {
        console.log('✅ Tabla sub_tables existe');
      } else {
        console.log('❌ Tabla sub_tables NO existe');
        return;
      }

      // 2. Verificar estructura de la tabla
      const tableStructure = await dbService.executeCustomQuery(
        'PRAGMA table_info(sub_tables)'
      );
      
      if (tableStructure.success && tableStructure.data?.rows) {
        console.log('📋 Estructura de tabla sub_tables:');
        tableStructure.data.rows.forEach((column: any) => {
          console.log(`   ${column.name}: ${column.type} ${column.notnull ? 'NOT NULL' : ''} ${column.pk ? 'PRIMARY KEY' : ''}`);
        });
      }

      // 3. Contar registros
      const countResult = await dbService.executeCustomQuery(
        'SELECT COUNT(*) as count FROM sub_tables'
      );
      
      if (countResult.success && countResult.data?.rows.length > 0) {
        const count = countResult.data.rows[0].count;
        console.log(`📊 Total de registros en sub_tables: ${count}`);
      }

      // 4. Listar todas las subtablas
      const allTablesResult = await dbService.executeCustomQuery(
        'SELECT subTableID, description, parent FROM sub_tables ORDER BY subTableID'
      );
      
      if (allTablesResult.success && allTablesResult.data?.rows) {
        console.log('📋 Subtablas en BD:');
        allTablesResult.data.rows.forEach((row: any, index: number) => {
          console.log(`  ${index + 1}. ${row.subTableID} - ${row.description} (parent: ${row.parent || 'N/A'})`);
        });
      }

      // 5. Verificar contenido de una subtabla específica
      const testTableResult = await dbService.executeCustomQuery(
        'SELECT * FROM sub_tables WHERE subTableID = "DISTRITOS"'
      );
      
      if (testTableResult.success && testTableResult.data?.rows.length > 0) {
        const testRow = testTableResult.data.rows[0];
        console.log('\n🧪 Prueba con subtabla DISTRITOS:');
        console.log(`   ID: ${testRow.subTableID}`);
        console.log(`   Descripción: ${testRow.description}`);
        console.log(`   Parent: ${testRow.parent}`);
        console.log(`   subTableValue (primeros 200 chars): ${testRow.subTableValue.substring(0, 200)}...`);
        
        // Intentar parsear el JSON
        try {
          const parsedValues = JSON.parse(testRow.subTableValue);
          console.log(`   ✅ JSON parseado correctamente: ${parsedValues.length} valores`);
          parsedValues.slice(0, 3).forEach((value: any, index: number) => {
            console.log(`     ${index + 1}. ${value.description} (ID: ${value.recordID})`);
          });
        } catch (error) {
          console.log(`   ❌ Error parseando JSON: ${error}`);
        }
      } else {
        console.log('❌ No se encontró la subtabla DISTRITOS para prueba');
      }

      // 6. Probar getSubTableById
      console.log('\n🧪 Probando getSubTableById con DISTRITOS...');
      const specificResult = await dbService.getSubTableById('DISTRITOS');
      if (specificResult.success) {
        console.log('✅ getSubTableById funcionó correctamente');
        console.log(`   Valores recuperados: ${specificResult.data.subTableValue.length}`);
      } else {
        console.log('❌ getSubTableById falló:', specificResult.error);
      }

      console.log('=== FIN DIAGNÓSTICO ===\n');
    } catch (error) {
      console.error('❌ Error en diagnoseSubTableIssue:', error);
    }
  }
}

// Nueva función para limpiar solo los campos de formularios
const clearFormFields = async () => {
  try {
    console.log('🧹 Limpiando campos de formularios...');
    const result = await dbService.executeCustomQuery('DELETE FROM form_fields');
    if (result.success) {
      console.log('✅ Campos de formularios eliminados. Re-sincroniza para obtener datos frescos con la corrección de dataDef.');
    } else {
      console.error('❌ Error limpiando campos:', result.error);
    }
  } catch (error) {
    console.error('❌ Error:', error);
  }
};

// Exportar instancia global para usar en consola de development
(global as any).dbDebug = DatabaseDebugger;

// Funciones rápidas para console
(global as any).dbStats = () => DatabaseDebugger.showDatabaseStats();
(global as any).dbForms = () => DatabaseDebugger.showAllForms();
(global as any).dbClear = () => DatabaseDebugger.clearAllData();
(global as any).dbTest = () => DatabaseDebugger.insertTestData();
(global as any).dbQuick = () => DatabaseDebugger.quickLog();
(global as any).dbDiag = () => DatabaseDebugger.runFullDiagnostic();
(global as any).dbSession = () => DatabaseDebugger.inspectSession();
(global as any).dbStorage = () => DatabaseDebugger.inspectStorage();
(global as any).dbClearStorage = () => DatabaseDebugger.clearStorage(); 
(global as any).dbClearFields = clearFormFields; 

// Función para probar subtablas
(global as any).dbSubTables = () => DatabaseDebugger.testSubTablesSync();
  
// Función para probar componentes de subtabla
(global as any).dbSubTableComponents = () => DatabaseDebugger.testSubTableComponents(); 

// Función para verificar estructura de subtablas
(global as any).dbVerifySubTableStructure = () => DatabaseDebugger.verifySubTableStructure(); 

// Función para diagnosticar problema de subtablas
(global as any).dbDiagnoseSubTableIssue = () => DatabaseDebugger.diagnoseSubTableIssue();

// Función específica para diagnosticar subtablas
(global as any).debugSubTablesIssue = () => debugSubTablesIssue();

// Función específica para diagnosticar subtablas
export const debugSubTablesIssue = async () => {
  console.log('\n🔍 === DIAGNÓSTICO ESPECÍFICO DE SUBTABLAS ===');
  
  try {
    // 1. Verificar qué subtablas existen en la BD
    console.log('\n1️⃣ Verificando subtablas en BD...');
    const allSubTablesResult = await dbService.executeCustomQuery(
      'SELECT subTableID, description, parent, LENGTH(subTableValue) as valueLength FROM sub_tables ORDER BY subTableID'
    );
    
    if (allSubTablesResult.success && allSubTablesResult.data) {
      console.log('Subtablas encontradas en BD:');
      (allSubTablesResult.data as any[]).forEach((table, index) => {
        console.log(`   ${index + 1}. ${table.subTableID} - ${table.description} (parent: ${table.parent || 'none'}) - ${table.valueLength} chars`);
      });
    } else {
      console.log('❌ Error obteniendo subtablas:', allSubTablesResult.error);
    }

    // 2. Probar búsqueda específica para cada subtabla
    console.log('\n2️⃣ Probando búsqueda por ID para cada subtabla...');
    const testSubTables = ['DISTRITOS', 'BASES', 'CASERIOS', 'ACTIVIDAD', 'ACTIVIDADDETALLE'];
    
    for (const subTableID of testSubTables) {
      console.log(`\n   Probando "${subTableID}":`);
      
      // Verificar si existe en la BD
      const existsResult = await dbService.executeCustomQuery(
        'SELECT COUNT(*) as count FROM sub_tables WHERE subTableID = ?',
        [subTableID]
      );
      
      if (existsResult.success && existsResult.data) {
        const count = (existsResult.data as any[])[0].count;
        console.log(`     ✅ Existe en BD: ${count} registros`);
        
        if (count > 0) {
          // Obtener el registro completo
          const recordResult = await dbService.executeCustomQuery(
            'SELECT * FROM sub_tables WHERE subTableID = ?',
            [subTableID]
          );
          
          if (recordResult.success && recordResult.data && (recordResult.data as any[]).length > 0) {
            const record = (recordResult.data as any[])[0];
            console.log(`     📄 Registro encontrado:`);
            console.log(`        - subTableID: "${record.subTableID}"`);
            console.log(`        - description: "${record.description}"`);
            console.log(`        - parent: "${record.parent || 'null'}"`);
            console.log(`        - subTableValue length: ${record.subTableValue ? record.subTableValue.length : 0}`);
            console.log(`        - subTableValue preview: "${record.subTableValue ? record.subTableValue.substring(0, 100) : 'null'}..."`);
            
            // Intentar parsear el JSON
            if (record.subTableValue) {
              try {
                const parsed = JSON.parse(record.subTableValue);
                console.log(`        - JSON parseado: ${Array.isArray(parsed) ? parsed.length : 'no es array'} elementos`);
                if (Array.isArray(parsed) && parsed.length > 0) {
                  console.log(`        - Primer elemento:`, parsed[0]);
                }
              } catch (parseError) {
                console.log(`        - ❌ Error parseando JSON:`, parseError);
              }
            }
          }
        }
      } else {
        console.log(`     ❌ Error verificando existencia:`, existsResult.error);
      }
      
      // Probar getSubTableById
      console.log(`     🧪 Probando getSubTableById("${subTableID}"):`);
      const getResult = await dbService.getSubTableById(subTableID);
      if (getResult.success) {
        const subTable = getResult.data as any;
        console.log(`        ✅ getSubTableById exitoso:`);
        console.log(`           - ID: "${subTable.subTableID}"`);
        console.log(`           - Descripción: "${subTable.description}"`);
        console.log(`           - Parent: "${subTable.parent || 'null'}"`);
        console.log(`           - Valores: ${subTable.subTableValue ? subTable.subTableValue.length : 0} elementos`);
      } else {
        console.log(`        ❌ getSubTableById falló:`, getResult.error);
      }
    }

    // 3. Verificar estructura de la tabla
    console.log('\n3️⃣ Verificando estructura de tabla sub_tables...');
    const structureResult = await dbService.executeCustomQuery(
      "PRAGMA table_info(sub_tables)"
    );
    
    if (structureResult.success && structureResult.data) {
      console.log('Estructura de tabla sub_tables:');
      (structureResult.data as any[]).forEach(column => {
        console.log(`   - ${column.name} (${column.type}) ${column.notnull ? 'NOT NULL' : 'NULL'}`);
      });
    }

    console.log('\n✅ === FIN DIAGNÓSTICO SUBTABLAS ===\n');
    
  } catch (error) {
    console.error('❌ Error en diagnóstico de subtablas:', error);
  }
};