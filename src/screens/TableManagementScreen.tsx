import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  FlatList 
} from 'react-native';
import { CONFIG } from '../config';
import { Person, FormFieldTable, SubTable } from '../types';
import { 
  TableRecord, 
  TableValue, 
  createEmptyRecord, 
  validateRecord 
} from '../components/form/components/common';
import { TableRecordDialog } from '../components/form/components/table';
import { ImageThumbnail } from '../components/ImageThumbnail';
import { DatabaseService } from '../services/DatabaseService';

interface TableManagementScreenProps {
  navigation: any;
  route: {
    params: {
      fieldId: string;
      fieldName: string;
      tableData: TableValue;
      persons: Person[];
      formValues?: {[key: string]: {field: any, value: any}};
      allFormFields?: any[];
      onUpdate: (updatedData: TableValue) => void;
    };
  };
}

const TableManagementScreen: React.FC<TableManagementScreenProps> = ({ 
  route, 
  navigation 
}) => {
  const { fieldName, tableData, persons, formValues = {}, allFormFields = [], onUpdate } = route.params;
  const [data, setData] = useState<TableValue>(tableData);
  const [showDialog, setShowDialog] = useState(false);
  const [editingRecord, setEditingRecord] = useState<TableRecord | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [subTables, setSubTables] = useState<{[key: string]: SubTable}>({});
  const [_loadingSubTables, setLoadingSubTables] = useState(false);

  // Mantener una referencia a los datos actuales
  const dataRef = useRef(data);

  // Cargar las subtablas necesarias para los componentes SubTb y SubTbM
  useEffect(() => {
    const loadSubTables = async () => {
      setLoadingSubTables(true);
      try {
        const dbService = DatabaseService.getInstance();
        const newSubTables: {[key: string]: SubTable} = {};
        
        // Identificar qué subtablas necesitamos cargar
        const neededSubTables = new Set<string>();
        data.columns.forEach(column => {
          if ((column.dataType === 'SubTb' || column.dataType === 'SubTbM') && column.dataDef) {
            neededSubTables.add(column.dataDef);
          }
        });
        
        console.log('🔍 Cargando subtablas necesarias:', Array.from(neededSubTables));
        
        // Cargar cada subtabla
        for (const subTableId of neededSubTables) {
          try {
            const result = await dbService.getSubTableById(subTableId);
            if (result.success && result.data) {
              newSubTables[subTableId] = result.data as SubTable;
              console.log(`✅ Subtabla ${subTableId} cargada con ${result.data.subTableValue.length} valores`);
            } else {
              console.warn(`⚠️ No se pudo cargar la subtabla ${subTableId}:`, result.error);
            }
          } catch (error) {
            console.error(`❌ Error cargando subtabla ${subTableId}:`, error);
          }
        }
        
        setSubTables(newSubTables);
        console.log('✅ Subtablas cargadas:', Object.keys(newSubTables));
      } catch (error) {
        console.error('❌ Error general cargando subtablas:', error);
      } finally {
        setLoadingSubTables(false);
      }
    };
    
    if (data.columns.length > 0) {
      loadSubTables();
    }
  }, [data.columns]);

  // Actualizar la referencia cuando cambian los datos
  useEffect(() => {
    console.log('🔄 Actualizando referencia de datos');
    console.log('  - Datos actuales:', JSON.stringify(data, null, 2));
    dataRef.current = data;
  }, [data]);

  // Sincronizar con los datos de la tabla cuando cambian externamente
  useEffect(() => {
    console.log('🔄 Verificando actualización de tableData');
    console.log('  - TableData:', JSON.stringify(tableData, null, 2));
    console.log('  - Datos actuales:', JSON.stringify(dataRef.current, null, 2));

    if (tableData && tableData.records && 
        JSON.stringify(tableData.records) !== JSON.stringify(dataRef.current.records)) {
      console.log('📥 Actualizando datos desde tableData');
      setData(tableData);
    }
  }, [tableData]);

  const handleAddRecord = () => {
    const newRecord = createEmptyRecord(data.columns);
    setEditingRecord(newRecord);
    setIsEditing(false);
    setShowDialog(true);
  };

  const handleEditRecord = (record: TableRecord) => {
    setEditingRecord(record);
    setIsEditing(true);
    setShowDialog(true);
  };

  const handleDeleteRecord = (recordId: string) => {
    Alert.alert(
      'Confirmar eliminación',
      '¿Está seguro que desea eliminar este registro?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            const updatedData = {
              ...data,
              records: data.records.filter(r => r.id !== recordId)
            };
            console.log('TableManagementScreen: Eliminando registro:', updatedData);
            setData(updatedData);
            onUpdate(updatedData);
          }
        }
      ]
    );
  };

  const handleSaveRecord = (record: TableRecord) => {
    console.log('🔄 TableManagementScreen: Iniciando guardado de registro');
    console.log('📋 Registro original:', JSON.stringify(record, null, 2));
    console.log('📋 Estado actual de data:', JSON.stringify(data, null, 2));

    const errors = validateRecord(record, data.columns);
    if (errors.length > 0) {
      console.log('❌ Errores de validación:', errors);
      Alert.alert('Error de validación', errors.join('\n'));
      return;
    }

    // Limpiar y normalizar el registro antes de guardarlo
    const cleanRecord = { ...record };
    console.log('🧹 Limpiando registro...');
    data.columns.forEach(col => {
      const value = cleanRecord[col.fieldRef];
      console.log(`  - Campo ${col.fieldRef} (${col.dataType}):`, value);
      switch (col.dataType) {
        case 'Ent':
          cleanRecord[col.fieldRef] = value ? Number(value) : null;
          break;
        case 'Bool':
          cleanRecord[col.fieldRef] = Boolean(value);
          break;
        case 'SubTb':
          cleanRecord[col.fieldRef] = value ? Number(value) : null;
          break;
        case 'SubTbM':
          cleanRecord[col.fieldRef] = value ? String(value).trim() : '';
          break;
        default:
          cleanRecord[col.fieldRef] = value ? String(value).trim() : '';
      }
      console.log(`    → Valor limpio:`, cleanRecord[col.fieldRef]);
    });

    // Obtener los registros actuales
    const currentRecords = [...data.records];
    console.log('📊 Registros actuales:', currentRecords.length);
    
    // Actualizar o agregar el registro limpio
    let updatedRecords;
    if (isEditing) {
      console.log('✏️ Editando registro existente:', cleanRecord.id);
      updatedRecords = currentRecords.map(r => r.id === cleanRecord.id ? cleanRecord : r);
    } else {
      console.log('➕ Agregando nuevo registro');
      updatedRecords = [...currentRecords, cleanRecord];
    }
    console.log('📊 Registros actualizados:', updatedRecords.length);

    // Crear una versión limpia de los datos
    console.log('🧹 Limpiando columnas...');
    const cleanColumns = data.columns.map(col => {
      // Solo mantener las propiedades necesarias y agregar value requerido
      const { fieldRef, description, dataType, dataDef, requiered, when, valid, orden } = col;
      return { fieldRef, description, dataType, dataDef, requiered, when, valid, orden, value: null };
    });

    console.log('🧹 Limpiando registros...');
    const cleanRecords = updatedRecords.map(record => {
      // Crear una copia limpia del registro
      const cleanRec = { ...record };
      // Eliminar cualquier propiedad que no sea un campo de la tabla
      Object.keys(cleanRec).forEach(key => {
        if (!data.columns.find(col => col.fieldRef === key) && key !== 'id') {
          console.log(`  - Eliminando propiedad extra: ${key}`);
          delete cleanRec[key];
        }
      });
      return cleanRec;
    });

    const cleanData = {
      columns: cleanColumns,
      records: cleanRecords
    };
    
    console.log('✅ Datos limpios preparados:');
    console.log('  - Columnas:', cleanData.columns.length);
    console.log('  - Registros:', cleanData.records.length);
    console.log('  - Datos completos:', JSON.stringify(cleanData, null, 2));

    // Solo actualizar el estado local, no notificar al padre todavía
    console.log('💾 Guardando datos localmente...');
    setData(cleanData);
    setShowDialog(false);
    setEditingRecord(null);
    console.log('✅ Guardado local completado');
  };

  const handleBack = () => {
    console.log('🔄 TableManagementScreen: Iniciando retorno');
    console.log('📋 Estado actual de data:', JSON.stringify(data, null, 2));
    console.log('📋 Datos en referencia:', JSON.stringify(dataRef.current, null, 2));

    // Usar los datos más actualizados
    const currentData = dataRef.current;
    
    // Limpiar y normalizar los datos antes de enviarlos
    console.log('🧹 Limpiando datos para retorno...');
    
    console.log('🧹 Limpiando columnas...');
    const cleanColumns = currentData.columns.map(col => {
      // Solo mantener las propiedades necesarias y agregar value requerido
      const { fieldRef, description, dataType, dataDef, requiered, when, valid, orden } = col;
      return { fieldRef, description, dataType, dataDef, requiered, when, valid, orden, value: null };
    });

    console.log('🧹 Limpiando registros...');
    const cleanRecords = currentData.records.map((record, index) => {
      console.log(`  Procesando registro ${index + 1}/${currentData.records.length}`);
      // Crear una copia limpia del registro
      const cleanRecord = { ...record };
      // Asegurarse de que los valores sean del tipo correcto
      currentData.columns.forEach(col => {
        const value = cleanRecord[col.fieldRef];
        console.log(`    - Campo ${col.fieldRef} (${col.dataType}):`, value);
        switch (col.dataType) {
          case 'Ent':
            cleanRecord[col.fieldRef] = value ? Number(value) : null;
            break;
          case 'Bool':
            cleanRecord[col.fieldRef] = Boolean(value);
            break;
          case 'SubTb':
            cleanRecord[col.fieldRef] = value ? Number(value) : null;
            break;
          case 'SubTbM':
            cleanRecord[col.fieldRef] = value ? String(value).trim() : '';
            break;
          default:
            cleanRecord[col.fieldRef] = value ? String(value).trim() : '';
        }
        console.log(`      → Valor limpio:`, cleanRecord[col.fieldRef]);
      });
      return cleanRecord;
    });

    const cleanData = {
      columns: cleanColumns,
      records: cleanRecords
    };

    console.log('✅ Datos limpios preparados para retorno:');
    console.log('  - Columnas:', cleanData.columns.length);
    console.log('  - Registros:', cleanData.records.length);
    console.log('  - Datos completos:', JSON.stringify(cleanData, null, 2));

    // Asegurarse de que los datos estén sincronizados antes de volver
    setData(cleanData);
    dataRef.current = cleanData;

    console.log('💾 Enviando datos actualizados al padre...');
    onUpdate(cleanData);
    console.log('🔙 Navegando de vuelta...');
    navigation.goBack();
    console.log('✅ Proceso de retorno completado');
  };

  const renderCellValue = (record: TableRecord, column: FormFieldTable) => {
    const value = record[column.fieldRef];
    
    if (column.dataType === 'Ent' && (column.dataDef === 'PERSONA' || column.dataDef === 'PERSON')) {
      const person = persons.find(p => p.personID === value);
      return person ? person.fullName : 'No seleccionado';
    }

     if (column.dataType === 'Option' || column.dataType === 'option') {
    if (value === null || value === undefined) return 'No seleccionado';
    const options = column.dataDef ? column.dataDef.split('|') : [];
    const index = Number(value) - 1; // porque guardaste 1,2,3...
    return options[index]?.trim() || `Opción ${value}`;
  }
    
    if (column.dataType === 'SubTb' || column.dataType === 'SubTbM') {
      // Usar las subtablas cargadas directamente
      if (!column.dataDef || !subTables[column.dataDef]) {
        return 'No disponible';
      }
      
      const subTableData = subTables[column.dataDef];
      if (!subTableData || !subTableData.subTableValue) {
        return 'No disponible';
      }
      
      if (column.dataType === 'SubTb') {
        // Para SubTb, buscar un solo valor
        const selectedValue = subTableData.subTableValue.find((v: any) => v.recordID === value);
        return selectedValue ? selectedValue.description : 'No seleccionado';
      } else {
        // Para SubTbM, buscar múltiples valores
        if (!value) return 'No seleccionado';
        const selectedIds = value.split('|').map((id: any) => parseInt(id.trim())).filter((id: any) => !isNaN(id));
        const selectedValues = subTableData.subTableValue.filter((v: any) => selectedIds.includes(v.recordID));
        return selectedValues.length > 0 
          ? selectedValues.map((v: any) => v.description).join(', ') 
          : 'No seleccionado';
      }
    }
    
    if (column.dataType === 'Bool') {
      return value ? 'Sí' : 'No';
    }
    
    if (column.dataType === 'Date') {
      if (value) {
        const date = new Date(value);
        return date.toLocaleDateString();
      }
      return 'No seleccionado';
    }
    
    if (column.dataType === 'Fhoto' || column.dataType === 'Photo') {
      if (value && typeof value === 'string') {
        return <ImageThumbnail fileName={value} size={60} />;
      }
      return 'No hay imagen';
    }

    if (column.dataType === 'Gps') {
      if (value && typeof value === 'string') {
        try {
          const coords = JSON.parse(value);
          return `${coords.latitude}, ${coords.longitude}`;
        } catch (e) {
          return 'Coordenadas inválidas';
        }
      }
      return 'No hay ubicación';
    }
    
    return value || 'Vacío';
  };

  const renderRecord = ({ item, index }: { item: TableRecord; index: number }) => (
    <View style={styles.recordContainer}>
      <View style={styles.recordHeader}>
        <Text style={styles.recordTitle}>Registro {index + 1}</Text>
        <View style={styles.recordActions}>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => handleEditRecord(item)}
          >
            <Text style={styles.editButtonText}>Editar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDeleteRecord(item.id)}
          >
            <Text style={styles.deleteButtonText}>Eliminar</Text>
          </TouchableOpacity>
        </View>
      </View>
      
      <View style={styles.recordContent}>
        {data.columns.map(column => {
          const cellValue = renderCellValue(item, column);
          const isImageCell = column.dataType === 'Fhoto' || column.dataType === 'Photo';
          
          return (
            <View key={column.fieldRef} style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>{column.description}:</Text>
              <View style={[styles.fieldValueContainer, isImageCell && styles.imageFieldContainer]}>
                {typeof cellValue === 'string' ? (
                  <Text style={styles.fieldValue}>{cellValue}</Text>
                ) : (
                  cellValue
                )}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={handleBack}
        >
          <Text style={styles.backButtonText}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{fieldName}</Text>
        <TouchableOpacity 
          style={styles.addButton}
          onPress={handleAddRecord}
        >
          <Text style={styles.addButtonText}>+ Agregar</Text>
        </TouchableOpacity>
      </View>

      {/* Información de la tabla */}
      <View style={styles.infoContainer}>
        <Text style={styles.infoTitle}>Gestión de Registros</Text>
        <Text style={styles.infoSubtitle}>
          {data.records.length} registro{data.records.length !== 1 ? 's' : ''} • {data.columns.length} columna{data.columns.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {/* Lista de registros */}
      {data.records.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No hay registros</Text>
          <Text style={styles.emptySubtext}>Toca "Agregar" para crear el primer registro</Text>
        </View>
      ) : (
        <FlatList
          data={data.records}
          keyExtractor={(item) => item.id}
          renderItem={renderRecord}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Diálogo de edición */}
      {showDialog && editingRecord && (
        <TableRecordDialog
          visible={showDialog}
          isEditing={isEditing}
          record={editingRecord}
          columns={data.columns}
          persons={persons}
          formValues={formValues}
          allFormFields={allFormFields}
          onSave={handleSaveRecord}
          onCancel={() => setShowDialog(false)}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 40,
    paddingBottom: 15,
    paddingHorizontal: 20,
    backgroundColor: CONFIG.COLORS.primary,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  addButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  infoContainer: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  infoTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: CONFIG.COLORS.secondaryText,
    marginBottom: 4,
  },
  infoSubtitle: {
    fontSize: 14,
    color: CONFIG.COLORS.gray,
  },
  listContainer: {
    padding: 20,
  },
  recordContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  recordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  recordTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: CONFIG.COLORS.secondaryText,
  },
  recordActions: {
    flexDirection: 'row',
    gap: 8,
  },
  editButton: {
    backgroundColor: CONFIG.COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  editButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  deleteButton: {
    backgroundColor: '#FF4444',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  recordContent: {
    padding: 16,
  },
  fieldRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: CONFIG.COLORS.secondaryText,
    width: 120,
    marginRight: 8,
  },
  fieldValueContainer: {
    flex: 1,
  },
  imageFieldContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  fieldValue: {
    fontSize: 14,
    color: CONFIG.COLORS.gray,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: CONFIG.COLORS.gray,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: CONFIG.COLORS.gray,
    textAlign: 'center',
  },
  columnHeader: {
    fontSize: 14,
    fontWeight: '600',
    color: CONFIG.COLORS.secondaryText,
    marginBottom: 4,
  },
  required: {
    color: '#FF4444',
  },

});

export default TableManagementScreen; 