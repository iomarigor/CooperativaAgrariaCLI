import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { TableInputProps, commonStyles, parseColumns, TableValue, FormFieldTable } from '../common';
import { CONFIG } from '../../../../config';

// Contexto temporal para la navegación - en un proyecto real se usaría el contexto de navegación
let globalNavigation: any = null;

export const setTableNavigation = (navigation: any) => {
  globalNavigation = navigation;
};

export const TableInput: React.FC<TableInputProps> = ({ 
  field, 
  value, 
  onChange, 
  error, 
  persons = [],
  formValues = {},
  allFormFields = []
}) => {
  console.log(`🔍 TableInput: Renderizando ${field.formFieldID}`);
  console.log('📋 Value recibido:', JSON.stringify(value, null, 2));

  // Mantener una referencia al último valor válido
  const lastValidValue = useRef(value);

  const [tableData, setTableData] = useState<TableValue>(() => {
    // Inicializar con el valor proporcionado o un estado vacío
    if (value && value.records) {
      console.log('📥 Inicializando con datos existentes:', value.records.length, 'registros');
      return value;
    }
    console.log('⚠️ Inicializando con datos vacíos');
    return {
      records: [],
      columns: parseColumns(field.dataDef)
    };
  });

  useEffect(() => {
    console.log('🔄 TableInput: useEffect - Verificando actualización');
    console.log('📋 Value actual:', JSON.stringify(value, null, 2));
    console.log('📋 TableData actual:', JSON.stringify(tableData, null, 2));
    
    // Solo actualizar si el valor es válido y diferente al actual
    if (value && value.records && 
        (value.records.length !== tableData.records.length || 
         JSON.stringify(value.records) !== JSON.stringify(tableData.records))) {
      
      console.log('📥 Actualizando datos:');
      console.log('  - Registros nuevos:', value.records.length);
      console.log('  - Registros actuales:', tableData.records.length);
      
      const columns = parseColumns(field.dataDef);
      const updatedData = {
        records: value.records,
        columns: columns
      };
      
      console.log('✅ Nuevos datos:', JSON.stringify(updatedData, null, 2));
      setTableData(updatedData);
      lastValidValue.current = updatedData;
    } else if (!value || !value.records) {
      console.log('⚠️ Valor no válido, manteniendo datos actuales');
    } else {
      console.log('ℹ️ No se requiere actualización');
    }
  }, [field.dataDef, value]);

  const handleNavigateToTable = () => {
    console.log('🔄 Navegando a la pantalla de tabla');
    console.log('📋 Datos actuales:', JSON.stringify(tableData, null, 2));
    
    if (globalNavigation) {
      // Usar el último valor válido o el estado actual
      const dataToSend = lastValidValue.current || tableData;
      console.log('📤 Enviando datos a TableManagement:', JSON.stringify(dataToSend, null, 2));
      
      globalNavigation.navigate('TableManagement', {
        fieldId: field.formFieldID,
        fieldName: field.description,
        tableData: dataToSend,
        persons: persons,
        formValues: formValues,
        allFormFields: allFormFields,
        onUpdate: (updatedData: TableValue) => {
          console.log('📥 TableInput: Recibiendo datos actualizados');
          console.log('  - Registros:', updatedData.records.length);
          console.log('  - Datos completos:', JSON.stringify(updatedData, null, 2));
          
          // Actualizar tanto el estado como la referencia
          setTableData(updatedData);
          lastValidValue.current = updatedData;
          onChange(updatedData);
          
          console.log('✅ Actualización completada');
        }
      });
    } else {
      console.warn('⚠️ Navegación no disponible. Asegúrate de llamar setTableNavigation() desde FormScreen');
    }
  };

  const recordCount = tableData.records.length;
  const columnsCount = tableData.columns.length;

  return (
    <View style={commonStyles.inputContainer}>
      <Text style={commonStyles.label}>
        {field.description}
        {field.requiered && <Text style={commonStyles.required}> *</Text>}
      </Text>
      
      <TouchableOpacity
        style={[styles.tableContainer, error && commonStyles.inputError]}
        onPress={handleNavigateToTable}
      >
        <View style={styles.tableHeader}>
          <Text style={styles.tableTitle}>
            {field.description}
          </Text>
          <Text style={styles.tableCount}>
            {recordCount} registro{recordCount !== 1 ? 's' : ''}
          </Text>
        </View>
        
        <View style={styles.tableInfo}>
          <Text style={styles.tableInfoText}>
            {columnsCount} columna{columnsCount !== 1 ? 's' : ''} • Toca para gestionar
          </Text>
          <Text style={styles.arrowIcon}>→</Text>
        </View>
      </TouchableOpacity>
      
      {error && <Text style={commonStyles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  tableContainer: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 16,
    backgroundColor: '#FFFFFF',
    minHeight: 80,
  },
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  tableTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: CONFIG.COLORS.secondaryText,
    flex: 1,
  },
  tableCount: {
    fontSize: 14,
    fontWeight: '500',
    color: CONFIG.COLORS.primary,
    backgroundColor: `${CONFIG.COLORS.primary}20`,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tableInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tableInfoText: {
    fontSize: 14,
    color: CONFIG.COLORS.gray,
  },
  arrowIcon: {
    fontSize: 16,
    color: CONFIG.COLORS.gray,
  },
}); 