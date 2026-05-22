import React, { useState, useEffect } from 'react';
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
  const [tableData, setTableData] = useState<TableValue>({
    records: [],
    columns: []
  });

  useEffect(() => {
    const columns = parseColumns(field.dataDef);

    // Inicializar o actualizar el estado de la tabla
    if (value && value.records && value.columns) {
      setTableData(value);
    } else {
      const initialData: TableValue = {
        records: [],
        columns: columns
      };
      setTableData(initialData);
      // NO llamar onChange aquí para evitar interferir con otros campos
      // El onChange se llamará solo cuando el usuario interactúe con la tabla
    }
  }, [field.dataDef, value]);

  const handleNavigateToTable = () => {
    if (globalNavigation) {
      globalNavigation.navigate('TableManagement', {
        fieldId: field.formFieldID,
        fieldName: field.description,
        tableData: tableData,
        persons: persons,
        formValues: formValues,
        allFormFields: allFormFields,
        onUpdate: (updatedData: TableValue) => {
          setTableData(updatedData);
          onChange(updatedData);
        }
      });
    } else {
      console.warn('Navegación no disponible. Asegúrate de llamar setTableNavigation() desde FormScreen');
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