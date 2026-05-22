import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  TextInput,
  ScrollView,
  Dimensions
} from 'react-native';
import { BaseInputProps, commonStyles, SubTableInputProps } from '../common';

interface SqlData {
  columns: string[];
  rows: string[][];
}

interface FilterConfig {
  column: string;
  referenceField: string;
}

export const SqlInput: React.FC<SubTableInputProps> = ({
  field,
  value,
  onChange,
  error,
  formValues = {},
  allFormFields = [],
  showIn = 'form',
  formDataTable = {},
  columnsTable = []
}) => {
  const [showDialog, setShowDialog] = useState(false);
  const [searchText, setSearchText] = useState('');

  // Parsear el CSV desde dataDef
  const parseCsv = (csvData: string, filterDefault: string | null): SqlData => {
    try {
      console.log('CSV Data original:', csvData);
      console.log('Filter Default:', filterDefault);
      // Dividir por filas (usar el literal \r\n, no la cadena '\\r\\n')
      const lines = csvData.split('\r\n').filter(line => line.trim());
      console.log('Líneas encontradas:', lines.length);
      
      if (lines.length < 2) {
        console.log('No hay suficientes líneas en el CSV');
        return { columns: [], rows: [] };
      }

      // Obtener columnas de la primera línea
      const columns = lines[0].split(';').map(col => col.trim());
      console.log('Columnas:', columns);

      // Procesar las filas restantes
      const rows = lines.slice(1).map(line => {
        let row = line;
        // Manejar valores entre comillas que puedan contener delimitadores
        const matches = row.match(/"([^"]*)"/g);
        if (matches) {
          matches.forEach(match => {
            // Reemplazar temporalmente los punto y coma dentro de las comillas
            const clean = match.replace(/;/g, '{{SEMICOLON}}')
                             .replace(/"/g, '')
                             .trim();
            row = row.replace(match, clean);
          });
        }
        
        // Dividir por punto y coma y procesar cada celda
        const cells = row.split(';').map(cell => 
          cell.trim()
              .replace(/{{SEMICOLON}}/g, ';') // Restaurar punto y coma originales
        );

        console.log('Fila procesada:', cells);
        return cells;
      });

      return { columns, rows };
    } catch (error) {
      console.error('Error parsing CSV:', error);
      console.error('Error details:', error instanceof Error ? error.message : 'Unknown error');
      return { columns: [], rows: [] };
    }
  };

  // Parsear la configuración de filtrado desde el valor default
  const parseFilterConfig = (defaultValue: string | null): FilterConfig | null => {
    if (!defaultValue) return null;
    
    const match = defaultValue.match(/(\w+)=\{(\w+)\}/);
    if (!match) return null;

    return {
      column: match[1],
      referenceField: match[2]
    };
  };

  const sqlData = useMemo(() => parseCsv(field.dataDef || '', field.default || null), [field.dataDef, field.default]);
  
  console.log('Field default value:', field.default);
  console.log('Form values:', formValues);
  console.log('Form data table:', formDataTable);

  // Obtener la configuración de filtrado
  const filterConfig = useMemo(() => {
    const config = parseFilterConfig(field.default || '');
    console.log('Filter config:', config);
    return config;
  }, [field.default]);

  // Obtener el valor de referencia basado en el contexto (formulario o tabla)
  const getReferenceValue = (fieldId: string) => {
    console.log('Getting reference value for:', fieldId);
    console.log('Show in:', showIn);
    
    if (showIn === 'table') {
      // Si estamos en una tabla, buscar en formDataTable
      const value = formDataTable[fieldId];
      console.log('Table value:', value);
      return value;
    } else {
      // Si estamos en un formulario, buscar en formValues
      const fieldData = formValues?.[fieldId];
      console.log('Form field data:', fieldData);
      const value = fieldData?.value;
      console.log('Form value:', value);
      return value;
    }
  };

  // Filtrar filas basado en el texto de búsqueda y la configuración de filtrado
  const filteredRows = useMemo(() => {
    let rows = sqlData.rows;

    // Aplicar filtro por configuración si existe
    if (filterConfig) {
      console.log('Applying filter config:', filterConfig);
      const referenceValue = getReferenceValue(filterConfig.referenceField);

      console.log('Reference value:', referenceValue);
      
      if (referenceValue) {
        const columnIndex = sqlData.columns.findIndex(col => col === filterConfig.column);
        console.log('Column index:', columnIndex, 'for column:', filterConfig.column);
        console.log('Available columns:', sqlData.columns);
        
        if (columnIndex !== -1) {
          rows = rows.filter(row => {
            const cellValue = row[columnIndex];
            console.log('Comparing:', cellValue, '===', referenceValue);
            return cellValue === String(referenceValue);
          });
        }
      }
    }

    // Aplicar filtro por texto de búsqueda
    if (searchText) {
      const searchLower = searchText.toLowerCase();
      rows = rows.filter(row =>
        row.some(cell => cell.toLowerCase().includes(searchLower))
      );
    }

    console.log('Filtered rows:', rows);
    return rows;
  }, [sqlData.rows, searchText, filterConfig, formValues, formDataTable, showIn]);

  const handleSelect = (rowData: string[]) => {
    // Aquí puedes decidir qué valor guardar, por ejemplo la primera columna
    onChange(rowData[0]);
    setShowDialog(false);
  };

  return (
    <View style={commonStyles.inputContainer}>
      <Text style={commonStyles.label}>
        {field.description}
        {field.requiered && <Text style={commonStyles.required}> *</Text>}
      </Text>

      <TouchableOpacity
        style={[styles.button, error && commonStyles.inputError]}
        onPress={() => setShowDialog(true)}
      >
        <Text style={styles.buttonText}>
          {value ? 'Consultar Datos' : 'Consultar Datos'}
        </Text>
      </TouchableOpacity>

      {value && (
        <Text style={styles.selectedValue}>
          Seleccionado: {value}
        </Text>
      )}

      {error && <Text style={commonStyles.errorText}>{error}</Text>}

      <Modal visible={showDialog} animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar..."
              value={searchText}
              onChangeText={setSearchText}
            />
          </View>

          <ScrollView horizontal>
            <ScrollView>
              <View style={styles.tableContainer}>
                {/* Header */}
                <View style={styles.headerRow}>
                  {sqlData.columns.map((column, index) => (
                    <View key={index} style={styles.headerCell}>
                      <Text style={styles.headerText}>{column}</Text>
                    </View>
                  ))}
                </View>

                {/* Rows */}
                {filteredRows.map((row, rowIndex) => (
                  <TouchableOpacity
                    key={rowIndex}
                    style={styles.row}
                    onPress={() => handleSelect(row)}
                  >
                    {row.map((cell, cellIndex) => (
                      <View key={cellIndex} style={styles.cell}>
                        <Text style={styles.cellText}>{cell}</Text>
                      </View>
                    ))}
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </ScrollView>

          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setShowDialog(false)}
          >
            <Text style={styles.closeButtonText}>Cerrar</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#007AFF',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontSize: 16,
  },
  selectedValue: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 16,
  },
  searchContainer: {
    padding: 8,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    marginBottom: 16,
  },
  searchInput: {
    height: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  tableContainer: {
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  headerRow: {
    flexDirection: 'row',
    backgroundColor: '#F5F5F5',
  },
  headerCell: {
    padding: 12,
    width: 150,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E0E0E0',
  },
  headerText: {
    fontWeight: 'bold',
    fontSize: 14,
  },
  row: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
  },
  cell: {
    padding: 12,
    width: 150,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E0E0E0',
  },
  cellText: {
    fontSize: 14,
  },
  closeButton: {
    backgroundColor: '#FF3B30',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  closeButtonText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontSize: 16,
  },
});
