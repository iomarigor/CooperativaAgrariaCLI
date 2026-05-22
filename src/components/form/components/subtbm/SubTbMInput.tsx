import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal, FlatList, StyleSheet, TextInput } from 'react-native';
import { SubTableInputProps, commonStyles } from '../common';
import { CONFIG } from '../../../../config';
import { dbService } from '../../../../services/DatabaseService';
import { SubTable, SubTableValue } from '../../../../types';

export const SubTbMInput: React.FC<SubTableInputProps> = ({ 
  field, 
  value, 
  onChange, 
  error,
  formValues,
  allFormFields = [], // Nueva prop para acceder a todos los campos del formulario
  showIn = 'form',
  formDataTable={},
  columnsTable=[]
}) => {
  const [showPicker, setShowPicker] = useState(false);
  const [subTable, setSubTable] = useState<SubTable | null>(null);
  const [filteredValues, setFilteredValues] = useState<SubTableValue[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Obtener la subtabla basada en dataDef
  useEffect(() => {
    const loadSubTable = async () => {
      if (!field.dataDef) {
        console.error('SubTbMInput: dataDef no definido para el campo', field.formFieldID);
        return;
      }
      
      // Limpiar comillas del dataDef si las tiene
      const cleanDataDef = (field.dataDef as string).replaceAll('"', '');
      
      setLoading(true);
      try {
        
        console.log(`SubTbMInput: Cargando subtabla ${cleanDataDef} para campo ${field.formFieldID}`);
        const result = await dbService.getSubTableById(cleanDataDef);
        
        if (result.success && result.data) {
          const subTableData = result.data as SubTable;
          setSubTable(subTableData);
          console.log(`SubTbMInput: Subtabla ${cleanDataDef} cargada con ${subTableData.subTableValue.length} valores`);
          
          // Aplicar filtros si hay parent
          applyFilters(subTableData);
        } else {
          console.error(`SubTbMInput: Error cargando subtabla ${cleanDataDef}:`, result.error);
        }
      } catch (error) {
        console.error(`SubTbMInput: Error cargando subtabla ${cleanDataDef}:`, error);
      } finally {
        setLoading(false);
      }
    };

    loadSubTable();
  }, [field.dataDef, field.formFieldID]);
  useEffect(() => {
    console.log('🔍 SubTbMInput: formDataTable:', formDataTable);
    console.log('🔍 SubTbMInput: columnsTable:', columnsTable);
    if(subTable && formDataTable && showIn === 'table'){
      applyFilters(subTable);
    }
  }, [formDataTable]);

  // Función para aplicar filtros basados en el campo padre
  const applyFilters = (subTableData: SubTable) => {
    console.log('🔍 SubTbMInput: showIn:', showIn);

    if (showIn === 'table') {
      // Buscar el campo padre que tenga dataDef igual al parent de esta subtabla table
      const parentField = columnsTable.find(formField => {
        console.log('🔍 Buscando table campo padre:', formField.dataDef, 'vs', subTableData.parent);
        return formField.dataDef === subTableData.parent;
      });
      if(subTableData.parent.length === 0){
        setFilteredValues(subTableData.subTableValue);
        return;
      }
      if (!parentField) {
        console.log(`SubTbMInput: No se encontró campo padre con dataDef "${subTableData.parent}"`);
        setFilteredValues([]);
        return;
      }
      console.log('🔍 SubTbMInput: parentField:', parentField.fieldRef.replaceAll('"', '').replaceAll('\'', ''));
      console.log('🔍 SubTbMInput: formDataTable:', formDataTable);
      console.log('🔍 SubTbMInput: formDataTable:', formDataTable[parentField.fieldRef.replaceAll('"', '').replaceAll('\'', '')]);
      const parentFieldData = formDataTable[parentField.fieldRef.replaceAll('"', '').replaceAll('\'', '')] || null;
      if (!parentFieldData) {
        // No hay valor seleccionado en el campo padre
        console.log(`SubTbMInput: No hay valor seleccionado en campo padre ${parentField.fieldRef} (${subTableData.parent})`);
        setFilteredValues([]);
        return;
      }
      const parentValue = parentFieldData;

      console.log(`SubTbMInput: Filtrando por parent ${subTableData.parent} = ${parentValue} (${parentField.fieldRef}) = ${parentValue}`);

      // Filtrar valores que tengan parentID igual al valor seleccionado
      const filtered = subTableData.subTableValue.filter(value => 
        value.parentID === parentValue
      );

      console.log(`SubTbMInput: ${filtered.length} valores filtrados de ${subTableData.subTableValue.length} totales`);
      setFilteredValues(filtered);
    }else if (showIn === 'form') {
      if (!subTableData.parent) {
        // No hay parent, mostrar todos los valores
        setFilteredValues(subTableData.subTableValue);
        return;
      }

      // Buscar el campo padre que tenga dataDef igual al parent de esta subtabla
      const parentField = allFormFields.find(formField => {
        return formField.dataDef === subTableData.parent;
      });

      if (!parentField) {
        console.log(`SubTbMInput: No se encontró campo padre con dataDef "${subTableData.parent}"`);
        setFilteredValues([]);
        return;
      }

      const parentFieldData = formValues[parentField.formFieldID];
      if (!parentFieldData || !parentFieldData.value) {
        // No hay valor seleccionado en el campo padre
        console.log(`SubTbMInput: No hay valor seleccionado en campo padre ${parentField.formFieldID} (${subTableData.parent})`);
        setFilteredValues([]);
        return;
      }

      const parentValue = parentFieldData.value;
      console.log(`SubTbMInput: Filtrando por parent ${subTableData.parent} (${parentField.formFieldID}) = ${parentValue}`);

      // Filtrar valores que tengan parentID igual al valor seleccionado
      const filtered = subTableData.subTableValue.filter(value => 
        value.parentID === parentValue
      );

      console.log(`SubTbMInput: ${filtered.length} valores filtrados de ${subTableData.subTableValue.length} totales`);
      setFilteredValues(filtered);
    }
  };

  // Re-aplicar filtros cuando cambien los valores del formulario
  useEffect(() => {
    if (subTable) {
      applyFilters(subTable);
    }
  }, [formValues, subTable]);

  // Filtrar valores por término de búsqueda
  const getFilteredValuesBySearch = () => {
    if (!searchTerm.trim()) {
      return filteredValues;
    }
    
    return filteredValues.filter(item => 
      item.description.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  // Función para obtener los valores seleccionados
  const getSelectedValues = (): SubTableValue[] => {
    if (!subTable || !value) return [];
    
    console.log(`SubTbMInput: Buscando valores seleccionados para ${field.formFieldID}`);
    console.log(`  Valor actual: "${value}" (tipo: ${typeof value})`);
    console.log(`  Subtabla tiene ${subTable.subTableValue.length} valores`);
    
    // Validar que value sea un string válido antes de hacer split
    if (typeof value !== 'string' || value.trim() === '') {
      console.log(`  ⚠️ Valor no válido para split, retornando array vacío`);
      return [];
    }
    
    const selectedIds = value.split('|').filter((id: string) => id.trim() !== '').map((id: string) => parseInt(id.trim()));
    console.log(`  IDs seleccionados:`, selectedIds);
    
    const selectedValues = subTable.subTableValue.filter(v => selectedIds.includes(v.recordID));
    console.log(`  ✅ Valores encontrados:`, selectedValues.map(v => `${v.recordID}: ${v.description}`));
    
    // Modificar el toString para cada valor seleccionado
    selectedValues.forEach(value => {
      value.toString = () => value.description;
    });
    
    return selectedValues;
  };

  const selectedValues = getSelectedValues();

  const handleCloseModal = () => {
    setShowPicker(false);
    setSearchTerm('');
  };

  // Función para manejar selección/deselección
  const handleSelection = (recordID: number) => {
    // Validar que value sea un string válido antes de hacer split
    let currentIds: number[] = [];
    
    if (value && typeof value === 'string' && value.trim() !== '') {
      currentIds = value.split('|').filter((id: string) => id.trim() !== '').map((id: string) => parseInt(id.trim()));
    }
    
    if (currentIds.includes(recordID)) {
      // Deseleccionar
      const newIds = currentIds.filter((id: number) => id !== recordID);
      onChange(newIds.length > 0 ? newIds.join('|') : '');
    } else {
      // Seleccionar
      const newIds = [...currentIds, recordID];
      onChange(newIds.join('|'));
    }
  };

  // Función para obtener texto de valores seleccionados
  const getSelectedText = () => {
    if (selectedValues.length === 0) {
      return `Seleccionar ${field.description.toLowerCase()}`;
    } else if (selectedValues.length === 1) {
      return selectedValues[0].description;
    } else {
      return `${selectedValues.length} elementos seleccionados`;
    }
  };

  return (
    <View style={commonStyles.inputContainer}>
      <Text style={commonStyles.label}>
        {field.description}
        {field.requiered && <Text style={commonStyles.required}> *</Text>}
      </Text>
      
      <TouchableOpacity
        style={[commonStyles.button, error && commonStyles.inputError]}
        onPress={() => setShowPicker(true)}
        disabled={loading}
      >
        <Text style={commonStyles.buttonText}>
          {loading ? 'Cargando...' : getSelectedText()}
        </Text>
      </TouchableOpacity>

      <Modal visible={showPicker} transparent animationType="slide">
        <View style={[commonStyles.modalOverlay, { justifyContent: 'center' }]}>
          <View style={styles.pickerContainer}>
            <View style={styles.header}>
              <Text style={commonStyles.modalTitle}>
                Seleccionar {field.description} (Múltiple)
              </Text>
              <TouchableOpacity onPress={handleCloseModal}>
                <Text style={styles.closeButton}>✕</Text>
              </TouchableOpacity>
            </View>
            
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar..."
              placeholderTextColor={CONFIG.COLORS.gray}
              value={searchTerm}
              onChangeText={setSearchTerm}
            />
            
            {loading ? (
              <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Cargando opciones...</Text>
              </View>
            ) : filteredValues.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>
                  {subTable?.parent ? 
                    'Seleccione primero el campo padre' : 
                    'No hay opciones disponibles'}
                </Text>
              </View>
            ) : (
              <FlatList
                data={getFilteredValuesBySearch()}
                keyExtractor={(item) => item.recordID.toString()}
                renderItem={({ item }) => {
                  const isSelected = selectedValues.some(v => v.recordID === item.recordID);
                  return (
                    <TouchableOpacity
                      style={[
                        commonStyles.listItem,
                        isSelected && styles.selectedItem
                      ]}
                      onPress={() => handleSelection(item.recordID)}
                    >
                      <Text style={[
                        commonStyles.listItemText,
                        isSelected && styles.selectedItemText
                      ]}>
                        {item.description}
                      </Text>
                      {isSelected && (
                        <Text style={styles.checkmark}>✓</Text>
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            )}

            <TouchableOpacity
              style={styles.pickerCancelButton}
              onPress={handleCloseModal}
            >
              <Text style={styles.pickerCancelText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {error && <Text style={commonStyles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  pickerContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    paddingTop: 15,
    margin: 20,
    maxHeight: '70%',
    minWidth: 300,
  },
  pickerButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  pickerCancelButton: {
    padding: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  pickerCancelText: {
    color: CONFIG.COLORS.secondaryText,
    fontSize: 16,
  },
  pickerClearButton: {
    flex: 1,
    padding: 12,
    backgroundColor: '#F44336',
    borderRadius: 8,
    alignItems: 'center',
  },
  pickerClearText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    color: CONFIG.COLORS.gray,
    fontSize: 16,
  },
  emptyContainer: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    color: CONFIG.COLORS.gray,
    fontSize: 16,
    textAlign: 'center',
  },
  selectedItem: {
    backgroundColor: CONFIG.COLORS.primary,
  },
  selectedItemText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    position: 'absolute',
    right: 15,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  closeButton: {
    fontSize: 18,
    color: CONFIG.COLORS.gray,
    marginLeft: 10,
  },
  searchInput: {
    height: 40,
    borderColor: CONFIG.COLORS.gray,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    marginBottom: 10,
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
  },
}); 