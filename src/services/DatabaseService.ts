import SQLite from 'react-native-sqlite-storage';
import { FormModule, FormField, DatabaseResult, Person, SubTable, SubTableValue, FormRes, FormResDetail, FormResponse } from '../types';

// Configurar SQLite para debugging
SQLite.DEBUG(true);
SQLite.enablePromise(true);

export class DatabaseService {
  private static instance: DatabaseService;
  private database: SQLite.SQLiteDatabase | null = null;
  private readonly DB_NAME = 'cooperativa_app.db';
  private readonly DB_VERSION = '1.0';
  private readonly DB_DISPLAY_NAME = 'Cooperativa Agraria DB';
  private readonly DB_SIZE = 200000;

  private constructor() {}

  public static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  // Abrir conexión a la base de datos
  public async initDatabase(): Promise<DatabaseResult> {
    try {
      if (this.database) {
        console.log('Database already opened');
        return { success: true };
      }

      console.log('Opening database...');
      this.database = await SQLite.openDatabase({
        name: this.DB_NAME,
        location: 'default',
      });

      console.log('Database opened successfully');
      
      // Crear tablas
      await this.createTables();
      
      return { success: true };
    } catch (error) {
      console.error('Error opening database:', error);
      return { 
        success: false, 
        error: `Failed to open database: ${error}` 
      };
    }
  }

  // Crear todas las tablas necesarias
  private async createTables(): Promise<void> {
    if (!this.database) {
      throw new Error('Database not initialized');
    }

    // Tabla para formularios/módulos
    const createFormsTable = `
      CREATE TABLE IF NOT EXISTS forms (
        formID INTEGER PRIMARY KEY,
        description TEXT NOT NULL,
        projectID INTEGER NOT NULL,
        periodID INTEGER NOT NULL,
        project TEXT NOT NULL,
        period TEXT NOT NULL,
        comments TEXT,
        lastUpdated DATETIME DEFAULT CURRENT_TIMESTAMP,
        syncStatus TEXT DEFAULT 'synced'
      );
    `;

    // Migrar tabla form_fields si existe con estructura anterior
    await this.migrateFormFieldsTable();

    // Tabla para campos de formularios
    const createFormFieldsTable = `
      CREATE TABLE IF NOT EXISTS form_fields (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        formID INTEGER NOT NULL,
        formDescription TEXT NOT NULL,
        formFieldID TEXT NOT NULL,
        description TEXT NOT NULL,
        dataType TEXT NOT NULL,
        dataDef TEXT NOT NULL,
        requiered BOOLEAN NOT NULL DEFAULT 0,
        when_condition TEXT NOT NULL,
        valid TEXT NOT NULL,
        orden INTEGER NOT NULL,
        default_value TEXT,
        lastUpdated DATETIME DEFAULT CURRENT_TIMESTAMP,
        syncStatus TEXT DEFAULT 'synced',
        FOREIGN KEY (formID) REFERENCES forms(formID)
      );
    `;

    // Tabla para metadatos de sincronización
    const createSyncMetaTable = `
      CREATE TABLE IF NOT EXISTS sync_metadata (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        table_name TEXT NOT NULL,
        last_sync DATETIME DEFAULT CURRENT_TIMESTAMP,
        record_count INTEGER DEFAULT 0
      );
    `;

    // Tabla para personas
    const createPersonsTable = `
      CREATE TABLE IF NOT EXISTS persons (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        personID INTEGER NOT NULL UNIQUE,
        firstName TEXT NOT NULL,
        lastName TEXT NOT NULL,
        fullName TEXT NOT NULL,
        lastUpdated DATETIME DEFAULT CURRENT_TIMESTAMP,
        syncStatus TEXT DEFAULT 'synced'
      );
    `;

    // Tabla para subtablas
    const createSubTablesTable = `
      CREATE TABLE IF NOT EXISTS sub_tables (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        subTableID TEXT NOT NULL UNIQUE,
        description TEXT NOT NULL,
        parent TEXT NOT NULL,
        subTableValue TEXT NOT NULL,
        lastUpdated DATETIME DEFAULT CURRENT_TIMESTAMP,
        syncStatus TEXT DEFAULT 'synced'
      );
    `;

    // Tabla para formularios respondidos
    const createFormResTable = `
      CREATE TABLE IF NOT EXISTS FormRes (
        idFormRes INTEGER PRIMARY KEY AUTOINCREMENT,
        FormID INTEGER NOT NULL,
        IDProyecto INTEGER NOT NULL DEFAULT 1,
        Descripcion TEXT,
        FechaCreacion DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (FormID) REFERENCES forms(formID)
      );
    `;

    // Tabla para detalles de formularios respondidos
    const createFormResDetailTable = `
      CREATE TABLE IF NOT EXISTS FormResDetail (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        idFormRes INTEGER NOT NULL,
        FormID INTEGER NOT NULL,
        FormFieldID TEXT NOT NULL,
        Value TEXT,
        FechaCreacion DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (idFormRes) REFERENCES FormRes(idFormRes),
        FOREIGN KEY (FormID) REFERENCES forms(formID)
      );
    `;

    try {
      await this.database.executeSql(createFormsTable);
      console.log('Forms table created successfully');
      
      await this.database.executeSql(createFormFieldsTable);
      console.log('Form fields table created successfully');
      
      await this.database.executeSql(createSyncMetaTable);
      console.log('Sync metadata table created successfully');
      
      await this.database.executeSql(createPersonsTable);
      console.log('Persons table created successfully');
      
      await this.database.executeSql(createSubTablesTable);
      console.log('Sub tables table created successfully');
      
      await this.database.executeSql(createFormResTable);
      console.log('FormRes table created successfully');
      
      await this.database.executeSql(createFormResDetailTable);
      console.log('FormResDetail table created successfully');
      
    } catch (error) {
      console.error('Error creating tables:', error);
      throw error;
    }
  }

  // Migrar tabla form_fields si existe con estructura anterior
  private async migrateFormFieldsTable(): Promise<void> {
    if (!this.database) return;

    try {
      // Verificar si la tabla existe
      const result = await this.database.executeSql(`
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name='form_fields'
      `);

      if (result[0].rows.length > 0) {
        console.log('Existing form_fields table found, checking structure...');
        
        // Verificar la estructura de la tabla
        const tableInfo = await this.database.executeSql(`
          PRAGMA table_info(form_fields)
        `);

        let hasOldStructure = false;
        let hasDefaultColumn = false;

        for (let i = 0; i < tableInfo[0].rows.length; i++) {
          const column = tableInfo[0].rows.item(i);
          // Verificar si tiene local_id o alguna constraint problemática
          if (column.name === 'local_id' || (column.name === 'id' && column.type === 'TEXT')) {
            hasOldStructure = true;
            break;
          }
          if (column.name === 'default_value') {
            hasDefaultColumn = true;
          }
        }

        if (!hasDefaultColumn) {
          console.log('Adding default_value column to form_fields table...');
          await this.database.executeSql(`
            ALTER TABLE form_fields 
            ADD COLUMN default_value TEXT;
          `);
          console.log('Added default_value column successfully');
        }

        if (hasOldStructure) {
          console.log('Dropping old form_fields table to create new structure...');
          
          // Eliminar tabla con estructura anterior
          await this.database.executeSql('DROP TABLE form_fields');
          
          console.log('Form fields table migration completed successfully');
        }
      }
    } catch (error) {
      console.error('Error migrating form_fields table:', error);
      // Si falla la migración, eliminar la tabla para que se cree nueva
      try {
        await this.database.executeSql('DROP TABLE IF EXISTS form_fields');
        console.log('Dropped form_fields table due to migration error');
      } catch (dropError) {
        console.error('Error dropping form_fields table:', dropError);
      }
    }
  }

  // CRUD operations para formularios
  
  // Guardar múltiples formularios (reemplaza todos)
  public async saveFormModules(forms: FormModule[]): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      // Limpiar tabla antes de insertar nuevos datos
      await this.database.executeSql('DELETE FROM forms');
      console.log('Forms table cleared');

      // Insertar nuevos formularios
      for (const form of forms) {
        const insertSql = `
          INSERT OR REPLACE INTO forms 
          (formID, description, projectID, periodID, project, period, comments, lastUpdated)
          VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        `;
        
        await this.database.executeSql(insertSql, [
          form.formID,
          form.description,
          form.projectID,
          form.periodID,
          form.project,
          form.period,
          form.comments || ''
        ]);
      }

      // Actualizar metadatos de sincronización
      await this.updateSyncMetadata('forms', forms.length);

      console.log(`Successfully saved ${forms.length} form modules to database`);
      return { success: true, data: forms.length };
    } catch (error) {
      console.error('Error saving form modules:', error);
      return { 
        success: false, 
        error: `Failed to save forms: ${error}` 
      };
    }
  }

  // Obtener todos los formularios
  public async getFormModules(): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      const result = await this.database.executeSql(
        'SELECT * FROM forms ORDER BY formID ASC'
      );

      const forms: FormModule[] = [];
      const rows = result[0].rows;
      
      for (let i = 0; i < rows.length; i++) {
        const row = rows.item(i);
        forms.push({
          formID: row.formID,
          description: row.description,
          projectID: row.projectID,
          periodID: row.periodID,
          project: row.project,
          period: row.period,
          comments: row.comments || ''
        });
      }

      console.log(`Retrieved ${forms.length} form modules from database`);
      return { success: true, data: forms };
    } catch (error) {
      console.error('Error getting form modules:', error);
      return { 
        success: false, 
        error: `Failed to get forms: ${error}` 
      };
    }
  }

  // Obtener un formulario por ID
  public async getFormModuleById(formID: number): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      const result = await this.database.executeSql(
        'SELECT * FROM forms WHERE formID = ?',
        [formID]
      );

      if (result[0].rows.length === 0) {
        return { success: false, error: 'Form not found' };
      }

      const row = result[0].rows.item(0);
      const form: FormModule = {
        formID: row.formID,
        description: row.description,
        projectID: row.projectID,
        periodID: row.periodID,
        project: row.project,
        period: row.period,
        comments: row.comments || ''
      };

      return { success: true, data: form };
    } catch (error) {
      console.error('Error getting form module by ID:', error);
      return { 
        success: false, 
        error: `Failed to get form: ${error}` 
      };
    }
  }

  // CRUD operations para campos de formularios
  
  // Guardar campos de un formulario específico
  public async saveFormFields(formID: number, fields: FormField[]): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      console.log(`=== GUARDANDO ${fields.length} CAMPOS PARA FORM ${formID} ===`);
      if (fields.length > 0) {
        console.log('Campos a guardar:', fields.map(f => ({ id: f.formFieldID, desc: f.description, orden: f.orden })));
      }

      // Limpiar campos existentes de este formulario
      await this.database.executeSql('DELETE FROM form_fields WHERE formID = ?', [formID]);
      console.log(`✅ Campos existentes para form ${formID} eliminados`);

      // Insertar nuevos campos
      for (const field of fields) {
        field.formID = formID;
        console.log(`Guardando campo: ${field.formFieldID} - ${field.description} (orden: ${field.orden})`);
        
        // Serializar dataDef a JSON string solo si es un objeto/array, no si es un string simple
        let serializedDataDef = field.dataDef;
        if (field.dataDef !== null && field.dataDef.length > 0 && field.dataDef !== '') {
          // Solo serializar si no es un string simple (para evitar agregar comillas innecesarias)
          if (typeof field.dataDef === 'object' || Array.isArray(field.dataDef)) {
            serializedDataDef = JSON.stringify(field.dataDef);
            console.log(`🔄 Serializando dataDef (objeto) para ${field.formFieldID}:`, serializedDataDef);
          } else {
            // Para strings simples, mantener como está
            serializedDataDef = field.dataDef;
            console.log(`📝 Manteniendo dataDef (string) para ${field.formFieldID}:`, serializedDataDef);
          }
        }
        
        const insertSql = `
          INSERT INTO form_fields 
          (formID, formDescription, formFieldID, description, dataType, dataDef, requiered, when_condition, valid, orden, default_value, lastUpdated)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        `;
        
        await this.database.executeSql(insertSql, [
          field.formID,
          field.formDescription,
          field.formFieldID,
          field.description,
          field.dataType,
          serializedDataDef,
          field.requiered ? 1 : 0,
          field.when,
          field.valid,
          field.orden,
          field.default || ''
        ]);
      }

      // Verificar que se guardaron correctamente
      const verifyResult = await this.database.executeSql(
        'SELECT COUNT(*) as count FROM form_fields WHERE formID = ?', 
        [formID]
      );
      const savedCount = verifyResult[0].rows.item(0).count;
      console.log(`🔍 Verificación: ${savedCount} campos guardados para form ${formID}`);

      // Actualizar metadatos de sincronización
      await this.updateSyncMetadata('form_fields', fields.length);

      console.log(`✅ Successfully saved ${fields.length} fields for form ${formID}`);
      return { success: true, data: fields.length };
    } catch (error) {
      console.error('Error saving form fields:', error);
      return { 
        success: false, 
        error: `Failed to save form fields: ${error}` 
      };
    }
  }

  // Obtener campos de un formulario específico
  public async getFormFields(formID: number): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      const result = await this.database.executeSql(
        'SELECT * FROM form_fields WHERE formID = ? ORDER BY orden ASC',
        [formID]
      );

      const fields: FormField[] = [];
      const rows = result[0].rows;
      
      for (let i = 0; i < rows.length; i++) {
        const row = rows.item(i);
        
        // Deserializar dataDef de JSON string si es posible
        let deserializedDataDef = row.dataDef;
        if (row.dataDef !== null && row.dataDef.length > 0 && row.dataDef !== '') {
          try {
            // Intentar parsear como JSON si parece ser un JSON válido
            if (row.dataDef.startsWith('[') || row.dataDef.startsWith('{')) {
              deserializedDataDef = JSON.parse(row.dataDef);
              console.log(`🔄 Deserializando dataDef para ${row.formFieldID}:`, deserializedDataDef);
            }
          } catch (error) {
            // Si falla el parseo, mantener como string
            console.log(`⚠️ No se pudo parsear dataDef para ${row.formFieldID}, manteniendo como string`);
            deserializedDataDef = row.dataDef;
          }
        }
        
        fields.push({
          id: row.id,
          formID: row.formID,
          formDescription: row.formDescription,
          formFieldID: row.formFieldID,
          description: row.description,
          dataType: row.dataType,
          dataDef: deserializedDataDef,
          requiered: row.requiered === 1,
          when: row.when_condition,
          valid: row.valid,
          orden: row.orden,
          default: row.default_value
        });
      }

      console.log(`Retrieved ${fields.length} fields for form ${formID}`);
      return { success: true, data: fields };
    } catch (error) {
      console.error('Error getting form fields:', error);
      return { 
        success: false, 
        error: `Failed to get form fields: ${error}` 
      };
    }
  }

  // Obtener todos los campos de formularios
  public async getAllFormFields(): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      const result = await this.database.executeSql(
        'SELECT * FROM form_fields ORDER BY formID ASC, orden ASC'
      );

      const fields: FormField[] = [];
      const rows = result[0].rows;
      
      for (let i = 0; i < rows.length; i++) {
        const row = rows.item(i);
        
        // Deserializar dataDef de JSON string si es posible
        let deserializedDataDef = row.dataDef;
        if (typeof row.dataDef === 'string' && row.dataDef.trim().length > 0) {
          try {
            // Intentar parsear como JSON si parece ser un JSON válido
            if (row.dataDef.startsWith('[') || row.dataDef.startsWith('{')) {
              deserializedDataDef = JSON.parse(row.dataDef);
              console.log(`🔄 Deserializando dataDef para ${row.formFieldID}:`, deserializedDataDef);
            }
          } catch (error) {
            // Si falla el parseo, mantener como string
            console.log(`⚠️ No se pudo parsear dataDef para ${row.formFieldID}, manteniendo como string`);
            deserializedDataDef = row.dataDef;
          }
        }
        
        fields.push({
          id: row.id,
          formID: row.formID,
          formDescription: row.formDescription,
          formFieldID: row.formFieldID,
          description: row.description,
          dataType: row.dataType,
          dataDef: deserializedDataDef,
          requiered: row.requiered === 1,
          when: row.when_condition,
          valid: row.valid,
          orden: row.orden,
          default: row.default_value
        });
      }

      console.log(`Retrieved ${fields.length} total form fields`);
      return { success: true, data: fields };
    } catch (error) {
      console.error('Error getting all form fields:', error);
      return { 
        success: false, 
        error: `Failed to get all form fields: ${error}` 
      };
    }
  }

  // CRUD operations para personas

  // Guardar múltiples personas (reemplaza todos)
  public async savePersons(persons: Person[]): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      // Limpiar tabla antes de insertar nuevos datos
      await this.database.executeSql('DELETE FROM persons');
      console.log('Persons table cleared');

      // Insertar nuevas personas
      for (const person of persons) {
        const insertSql = `
          INSERT OR REPLACE INTO persons 
          (personID, firstName, lastName, fullName, lastUpdated)
          VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
        `;
        
        await this.database.executeSql(insertSql, [
          person.personID,
          person.firstName,
          person.lastName,
          person.fullName
        ]);
      }

      console.log(`Saved ${persons.length} persons to database`);
      
      // Actualizar metadatos de sincronización
      await this.updateSyncMetadata('persons', persons.length);
      
      return { success: true };
    } catch (error) {
      console.error('Error saving persons:', error);
      return { 
        success: false, 
        error: `Failed to save persons: ${error}` 
      };
    }
  }

  // Obtener todas las personas
  public async getPersons(): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      const result = await this.database.executeSql(`
        SELECT * FROM persons 
        ORDER BY lastName, firstName
      `);

      const persons: Person[] = [];
      const rows = result[0].rows;
      
      for (let i = 0; i < rows.length; i++) {
        const row = rows.item(i);
        persons.push({
          id: row.id,
          personID: row.personID,
          firstName: row.firstName,
          lastName: row.lastName,
          fullName: row.fullName
        });
      }

      console.log(`Retrieved ${persons.length} persons from database`);
      return { success: true, data: persons };
    } catch (error) {
      console.error('Error getting persons:', error);
      return { 
        success: false, 
        error: `Failed to get persons: ${error}` 
      };
    }
  }

  // Obtener persona por ID
  public async getPersonById(personID: number): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      const result = await this.database.executeSql(
        'SELECT * FROM persons WHERE personID = ?',
        [personID]
      );

      if (result[0].rows.length === 0) {
        return { 
          success: false, 
          error: `Person with ID ${personID} not found` 
        };
      }

      const row = result[0].rows.item(0);
      const person: Person = {
        id: row.id,
        personID: row.personID,
        firstName: row.firstName,
        lastName: row.lastName,
        fullName: row.fullName
      };

      console.log(`Retrieved person: ${person.fullName}`);
      return { success: true, data: person };
    } catch (error) {
      console.error('Error getting person by ID:', error);
      return { 
        success: false, 
        error: `Failed to get person: ${error}` 
      };
    }
  }

  // CRUD operations para subtablas

  // Guardar subtablas (reemplaza todas)
  public async saveSubTables(subTables: SubTable[]): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      console.log(`🔄 Guardando ${subTables.length} subtablas en BD...`);

      // Limpiar tablas antes de insertar nuevos datos
      await this.database.executeSql('DELETE FROM sub_tables');
      console.log('✅ Tabla sub_tables limpiada');

      let totalValues = 0;

      // Insertar subtablas y sus valores
      for (const subTable of subTables) {
        console.log(`📝 Procesando subtabla: ${subTable.subTableID}`);
        console.log(`   Descripción: ${subTable.description}`);
        console.log(`   Parent: ${subTable.parent}`);
        console.log(`   Valores: ${subTable.subTableValue.length}`);
        
        // Serializar valores como JSON string
        const jsonValues = JSON.stringify(subTable.subTableValue);
        console.log(`   JSON serializado (primeros 100 chars): ${jsonValues.substring(0, 100)}...`);

        // Insertar la subtabla
        const insertSubTableSql = `
          INSERT OR REPLACE INTO sub_tables 
          (subTableID, description, parent, subTableValue, lastUpdated)
          VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
        `;
        
        await this.database.executeSql(insertSubTableSql, [
          subTable.subTableID,
          subTable.description,
          subTable.parent,
          jsonValues
        ]);

        console.log(`   ✅ Subtabla ${subTable.subTableID} insertada correctamente`);
        totalValues += subTable.subTableValue.length;
      }

      // Actualizar metadatos de sincronización
      await this.updateSyncMetadata('sub_tables', subTables.length);

      console.log(`✅ Proceso completado: ${subTables.length} subtablas con ${totalValues} valores guardadas`);
      return { success: true, data: { tables: subTables.length, values: totalValues } };
    } catch (error) {
      console.error('❌ Error saving sub tables:', error);
      return { 
        success: false, 
        error: `Failed to save sub tables: ${error}` 
      };
    }
  }

  // Obtener todas las subtablas
  public async getSubTables(): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      // Obtener todas las subtablas
      const subTablesResult = await this.database.executeSql(
        'SELECT * FROM sub_tables ORDER BY subTableID ASC'
      );

      const subTables: SubTable[] = [];
      const subTablesRows = subTablesResult[0].rows;
      
      for (let i = 0; i < subTablesRows.length; i++) {
        const subTableRow = subTablesRows.item(i);
        
        // Deserializar subTableValue de JSON string si es posible
        let deserializedSubTableValue: SubTableValue[] = [];
        if (subTableRow.subTableValue !== null && subTableRow.subTableValue.length > 0 && subTableRow.subTableValue !== '') {
          try {
            // Intentar parsear como JSON si parece ser un JSON válido
            if (subTableRow.subTableValue.startsWith('[') || subTableRow.subTableValue.startsWith('{')) {
              deserializedSubTableValue = JSON.parse(subTableRow.subTableValue);
              console.log(`🔄 Deserializando subTableValue para ${subTableRow.subTableID}:`, deserializedSubTableValue);
            }
          } catch (error) {
            // Si falla el parseo, mantener como string
            console.log(`⚠️ No se pudo parsear subTableValue para ${subTableRow.subTableID}, manteniendo como string`);
            deserializedSubTableValue = JSON.parse(subTableRow.subTableValue); // Fallback to string if parsing fails
          }
        }

        subTables.push({
          subTableID: subTableRow.subTableID,
          description: subTableRow.description,
          parent: subTableRow.parent,
          subTableValue: deserializedSubTableValue
        });
      }

      console.log(`Retrieved ${subTables.length} sub tables from database`);
      return { success: true, data: subTables };
    } catch (error) {
      console.error('Error getting sub tables:', error);
      return { 
        success: false, 
        error: `Failed to get sub tables: ${error}` 
      };
    }
  }

  // Obtener una subtabla específica por ID
  public async getSubTableById(subTableID: string): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      console.log(`🔍 Buscando subtabla con ID: "${subTableID}"`);

      // Obtener la subtabla
      const subTableResult = await this.database.executeSql(
        'SELECT * FROM sub_tables WHERE subTableID = ?',
        [subTableID.replaceAll('"', '')]
      );

      console.log(`📊 Resultado de búsqueda: ${subTableID} : ${subTableResult[0].rows.length} filas encontradas`);

      if (subTableResult[0].rows.length === 0) {
        // Verificar qué subtablas existen
        const allTablesResult = await this.database.executeSql(
          'SELECT subTableID FROM sub_tables ORDER BY subTableID'
        );
        
        const existingTables = [];
        for (let i = 0; i < allTablesResult[0].rows.length; i++) {
          existingTables.push(allTablesResult[0].rows.item(i).subTableID);
        }
        
        console.log(`📋 Subtablas existentes en BD: [${existingTables.join(', ')}]`);
        console.log(`❌ Subtabla "${subTableID}" no encontrada`);
        
        return { 
          success: false, 
          error: `Sub table with ID ${subTableID} not found. Available tables: [${existingTables.join(', ')}]` 
        };
      }

      const subTableRow = subTableResult[0].rows.item(0);
      console.log(`✅ Subtabla encontrada: ${subTableRow.subTableID}`);
      console.log(`   Descripción: ${subTableRow.description}`);
      console.log(`   Parent: ${subTableRow.parent}`);
      console.log(`   subTableValue (raw): ${subTableRow.subTableValue}`);

      // Deserializar subTableValue de JSON string si es posible
      let deserializedSubTableValue: SubTableValue[] = [];
      if (subTableRow.subTableValue !== null && subTableRow.subTableValue.length > 0 && subTableRow.subTableValue !== '') {
        try {
          // Intentar parsear como JSON si parece ser un JSON válido
          if (subTableRow.subTableValue.startsWith('[') || subTableRow.subTableValue.startsWith('{')) {
            deserializedSubTableValue = JSON.parse(subTableRow.subTableValue);
            console.log(`🔄 Deserializando subTableValue para ${subTableRow.subTableID}: ${deserializedSubTableValue.length} valores`);
          } else {
            console.log(`⚠️ subTableValue no parece ser JSON válido para ${subTableRow.subTableID}: ${subTableRow.subTableValue.substring(0, 50)}...`);
          }
        } catch (error) {
          // Si falla el parseo, mantener array vacío
          console.log(`⚠️ Error parseando subTableValue para ${subTableRow.subTableID}:`, error);
          console.log(`   Valor raw: ${subTableRow.subTableValue.substring(0, 100)}...`);
          deserializedSubTableValue = [];
        }
      } else {
        console.log(`⚠️ subTableValue está vacío para ${subTableRow.subTableID}`);
      }

      const subTable: SubTable = {
        subTableID: subTableRow.subTableID,
        description: subTableRow.description,
        parent: subTableRow.parent,
        subTableValue: deserializedSubTableValue
      };

      console.log(`Retrieved sub table: ${subTable.description} with ${subTable.subTableValue.length} values`);
      return { success: true, data: subTable };
    } catch (error) {
      console.error('Error getting sub table by ID:', error);
      return { 
        success: false, 
        error: `Failed to get sub table: ${error}` 
      };
    }
  }

  // Actualizar metadatos de sincronización
  private async updateSyncMetadata(tableName: string, recordCount: number): Promise<void> {
    if (!this.database) return;

    const updateSql = `
      INSERT OR REPLACE INTO sync_metadata (id, table_name, last_sync, record_count)
      VALUES (
        (SELECT id FROM sync_metadata WHERE table_name = ?),
        ?, 
        CURRENT_TIMESTAMP, 
        ?
      )
    `;
    
    await this.database.executeSql(updateSql, [tableName, tableName, recordCount]);
  }

  // Obtener información de sincronización
  public async getSyncInfo(): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      const result = await this.database.executeSql(
        'SELECT * FROM sync_metadata ORDER BY last_sync DESC'
      );

      const syncInfo: any[] = [];
      const rows = result[0].rows;
      
      for (let i = 0; i < rows.length; i++) {
        syncInfo.push(rows.item(i));
      }

      return { success: true, data: syncInfo };
    } catch (error) {
      console.error('Error getting sync info:', error);
      return { 
        success: false, 
        error: `Failed to get sync info: ${error}` 
      };
    }
  }

  // Funciones de debugging

  // Obtener estadísticas de todas las tablas
  public async getTableStats(): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      const stats: any = {};

      // Contar registros en forms
      const formsCount = await this.database.executeSql(
        'SELECT COUNT(*) as count FROM forms'
      );
      stats.forms = formsCount[0].rows.item(0).count;

      // Contar registros en form_fields
      const formFieldsCount = await this.database.executeSql(
        'SELECT COUNT(*) as count FROM form_fields'
      );
      stats.form_fields = formFieldsCount[0].rows.item(0).count;

      // Contar registros en persons
      const personsCount = await this.database.executeSql(
        'SELECT COUNT(*) as count FROM persons'
      );
      stats.persons = personsCount[0].rows.item(0).count;

      // Contar registros en sub_tables
      const subTablesCount = await this.database.executeSql(
        'SELECT COUNT(*) as count FROM sub_tables'
      );
      stats.sub_tables = subTablesCount[0].rows.item(0).count;

      // Obtener conteo de valores por subtabla (desde JSON)
      const subTablesData = await this.database.executeSql(
        'SELECT subTableID, subTableValue FROM sub_tables'
      );
      stats.sub_table_values_by_table = {};
      let totalSubTableValues = 0;
      for (let i = 0; i < subTablesData[0].rows.length; i++) {
        const row = subTablesData[0].rows.item(i);
        try {
          const values = JSON.parse(row.subTableValue);
          stats.sub_table_values_by_table[row.subTableID] = values.length;
          totalSubTableValues += values.length;
        } catch (error) {
          stats.sub_table_values_by_table[row.subTableID] = 0;
        }
      }
      stats.sub_table_values = totalSubTableValues;

      // Obtener conteo de form_fields por formID
      const formFieldsByForm = await this.database.executeSql(
        'SELECT formID, COUNT(*) as count FROM form_fields GROUP BY formID ORDER BY formID'
      );
      stats.form_fields_by_formID = {};
      for (let i = 0; i < formFieldsByForm[0].rows.length; i++) {
        const row = formFieldsByForm[0].rows.item(i);
        stats.form_fields_by_formID[row.formID] = row.count;
      }

      // Obtener info de sync_metadata
      const syncCount = await this.database.executeSql(
        'SELECT COUNT(*) as count FROM sync_metadata'
      );
      stats.sync_metadata = syncCount[0].rows.item(0).count;

      // Obtener tamaño de BD (aproximado)
      const pragmaResult = await this.database.executeSql('PRAGMA page_count');
      const pageCount = pragmaResult[0].rows.item(0).page_count;
      const pageSizeResult = await this.database.executeSql('PRAGMA page_size');
      const pageSize = pageSizeResult[0].rows.item(0).page_size;
      stats.database_size_bytes = pageCount * pageSize;
      stats.database_size_kb = Math.round(stats.database_size_bytes / 1024);

      console.log('Database stats:', stats);
      return { success: true, data: stats };
    } catch (error) {
      console.error('Error getting table stats:', error);
      return { 
        success: false, 
        error: `Failed to get stats: ${error}` 
      };
    }
  }

  // Limpiar toda la base de datos (para testing)
  public async clearAllData(): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      await this.database.executeSql('DELETE FROM forms');
      await this.database.executeSql('DELETE FROM form_fields');
      await this.database.executeSql('DELETE FROM persons');
      await this.database.executeSql('DELETE FROM sub_tables');
      await this.database.executeSql('DELETE FROM sync_metadata');
      
      console.log('All data cleared from database');
      return { success: true };
    } catch (error) {
      console.error('Error clearing data:', error);
      return { 
        success: false, 
        error: `Failed to clear data: ${error}` 
      };
    }
  }

  // Limpiar solo datos de configuración (mantener formularios respondidos)
  public async clearConfigurationData(): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      console.log('Limpiando datos de configuración...');
      
      // Limpiar solo las tablas de configuración, mantener FormRes y FormResDetail
      await this.database.executeSql('DELETE FROM forms');
      await this.database.executeSql('DELETE FROM form_fields');
      await this.database.executeSql('DELETE FROM persons');
      await this.database.executeSql('DELETE FROM sub_tables');
      await this.database.executeSql('DELETE FROM sync_metadata');
      
      console.log('Datos de configuración limpiados (formularios respondidos preservados)');
      return { success: true };
    } catch (error) {
      console.error('Error clearing configuration data:', error);
      return { 
        success: false, 
        error: `Failed to clear configuration data: ${error}` 
      };
    }
  }

  // Cerrar base de datos
  public async closeDatabase(): Promise<void> {
    if (this.database) {
      try {
        await this.database.close();
        this.database = null;
        console.log('Database closed successfully');
      } catch (error) {
        console.error('Error closing database:', error);
      }
    }
  }

  // Ejecutar query personalizada (para debugging)
  public async getFormFieldType(formFieldId: string): Promise<{ dataType: string } | null> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return null;
      }

      const query = `
        SELECT dataType
        FROM FormField
        WHERE FormFieldID = ?
      `;

      const result = await this.database.executeSql(query, [formFieldId]);
      
      if (result[0].rows.length > 0) {
        return result[0].rows.item(0);
      }

      return null;
    } catch (error) {
      console.error('Error getting form field type:', error);
      return null;
    }
  }

  public async executeCustomQuery(query: string, params: any[] = []): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      const result = await this.database.executeSql(query, params);
      
      // Convertir resultado a array de objetos
      const data: any[] = [];
      if (result[0].rows.length > 0) {
        for (let i = 0; i < result[0].rows.length; i++) {
          data.push(result[0].rows.item(i));
        }
      }

      return { 
        success: true, 
        data: {
          rows: data,
          rowsAffected: result[0].rowsAffected,
          insertId: result[0].insertId
        }
      };
    } catch (error) {
      console.error('Error executing custom query:', error);
      return { 
        success: false, 
        error: `Query failed: ${error}` 
      };
    }
  }

  // ===== MÉTODOS PARA FORMULARIOS RESPONDIDOS =====

  // Guardar formulario respondido
  public async saveFormResponse(formResponse: FormResponse): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      // Iniciar transacción
      await this.database.executeSql('BEGIN TRANSACTION');

      try {
        // Insertar en FormRes
        const insertFormResQuery = `
          INSERT INTO FormRes (FormID, IDProyecto, Descripcion)
          VALUES (?, ?, ?)
        `;
        
        const formResResult = await this.database.executeSql(
          insertFormResQuery,
          [
            formResponse.formRes.FormID,
            formResponse.formRes.IDProyecto,
            formResponse.formRes.Descripcion || ''
          ]
        );

        const idFormRes = formResResult[0].insertId;
        console.log('FormRes insertado con ID:', idFormRes);

        // Insertar detalles en FormResDetail
        for (const detail of formResponse.details) {
          console.log('Insertando detalle en FormResDetail:', detail);
          const insertDetailQuery = `
            INSERT INTO FormResDetail (idFormRes, FormID, FormFieldID, Value)
            VALUES (?, ?, ?, ?)
          `;
          
          await this.database.executeSql(
            insertDetailQuery,
            [
              idFormRes,
              detail.FormID,
              detail.FormFieldID,
              detail.Value || ''
            ]
          );
        }

        // Confirmar transacción
        await this.database.executeSql('COMMIT');
        
        console.log('Formulario respondido guardado exitosamente');
        return { 
          success: true, 
          data: { idFormRes, detailsCount: formResponse.details.length }
        };

      } catch (error) {
        // Revertir transacción en caso de error
        await this.database.executeSql('ROLLBACK');
        throw error;
      }

    } catch (error) {
      console.error('Error saving form response:', error);
      return { 
        success: false, 
        error: `Failed to save form response: ${error}` 
      };
    }
  }

  // Obtener formularios respondidos
  public async getFormResponses(): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      const query = `
        SELECT 
          fr.idFormRes,
          fr.FormID,
          fr.IDProyecto,
          fr.Descripcion,
          fr.FechaCreacion,
          f.description as FormDescription
        FROM FormRes fr
        LEFT JOIN forms f ON fr.FormID = f.formID
        ORDER BY fr.FechaCreacion DESC
      `;

      const result = await this.database.executeSql(query);
      const formResponses: any[] = [];
      
      for (let i = 0; i < result[0].rows.length; i++) {
        formResponses.push(result[0].rows.item(i));
      }

      return { success: true, data: formResponses };
    } catch (error) {
      console.error('Error getting form responses:', error);
      return { 
        success: false, 
        error: `Failed to get form responses: ${error}` 
      };
    }
  }

  // Obtener detalles de un formulario respondido
  public async getFormResponseDetails(idFormRes: number): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      const query = `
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
        LEFT JOIN form_fields ff ON frd.FormFieldID = ff.formFieldID AND frd.FormID = ff.formID
        WHERE frd.idFormRes = ?
        ORDER BY ff.orden ASC
      `;

      const result = await this.database.executeSql(query, [idFormRes]);
      const details: any[] = [];
      
      for (let i = 0; i < result[0].rows.length; i++) {
        details.push(result[0].rows.item(i));
      }

      return { success: true, data: details };
    } catch (error) {
      console.error('Error getting form response details:', error);
      return { 
        success: false, 
        error: `Failed to get form response details: ${error}` 
      };
    }
  }

  // Obtener formulario respondido completo (con detalles)
  public async getFormResponseComplete(idFormRes: number): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      // Obtener información del formulario respondido
      const formResQuery = `
        SELECT 
          fr.idFormRes,
          fr.FormID,
          fr.IDProyecto,
          fr.Descripcion,
          fr.FechaCreacion,
          f.description as FormDescription
        FROM FormRes fr
        LEFT JOIN forms f ON fr.FormID = f.formID
        WHERE fr.idFormRes = ?
      `;

      const formResResult = await this.database.executeSql(formResQuery, [idFormRes]);
      
      if (formResResult[0].rows.length === 0) {
        return { success: false, error: 'Form response not found' };
      }

      const formRes = formResResult[0].rows.item(0);

      // Obtener detalles
      const detailsResult = await this.getFormResponseDetails(idFormRes);
      
      if (!detailsResult.success) {
        return detailsResult;
      }

      return { 
        success: true, 
        data: {
          formRes,
          details: detailsResult.data
        }
      };

    } catch (error) {
      console.error('Error getting complete form response:', error);
      return { 
        success: false, 
        error: `Failed to get complete form response: ${error}` 
      };
    }
  }

  // Obtener todas las respuestas de un formulario específico para exportar
  public async getFormResponsesForExport(formID: number): Promise<DatabaseResult> {
    try {
      if (!this.database) {
        await this.initDatabase();
      }

      if (!this.database) {
        return { success: false, error: 'Database not available' };
      }

      console.log(`=== OBTENIENDO RESPUESTAS PARA EXPORTAR FORM ${formID} ===`);

      // Obtener todas las respuestas del formulario
      const query = `
        SELECT 
          fr.idFormRes,
          fr.FormID,
          fr.IDProyecto,
          fr.Descripcion,
          fr.FechaCreacion,
          frd.FormFieldID,
          frd.Value
        FROM FormRes fr
        INNER JOIN FormResDetail frd ON fr.idFormRes = frd.idFormRes
        WHERE fr.FormID = ?
        ORDER BY fr.FechaCreacion ASC, frd.FormFieldID ASC
      `;

      const result = await this.database.executeSql(query, [formID]);
      const responses: any[] = [];
      
      for (let i = 0; i < result[0].rows.length; i++) {
        const row = result[0].rows.item(i);
        responses.push({
          FormID: row.FormID,
          FormFieldID: row.FormFieldID,
          Value: row.Value || ''
        });
      }

      console.log(`✅ Obtenidas ${responses.length} respuestas para exportar`);
      return { success: true, data: responses };

    } catch (error) {
      console.error('Error getting form responses for export:', error);
      return { 
        success: false, 
        error: `Failed to get form responses for export: ${error}` 
      };
    }
  }
}

// Exportar instancia singleton
export const dbService = DatabaseService.getInstance(); 