import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal, FlatList, StyleSheet, TextInput } from 'react-native';
import { SubTableInputProps, commonStyles } from '../common';
import { CONFIG } from '../../../../config';
import { dbService } from '../../../../services/DatabaseService';
import { SubTable, SubTableValue } from '../../../../types';

export const SubTbInput: React.FC<SubTableInputProps> = ({ 
  field, 
  value, 
  onChange, 
  error,
  formValues,
  allFormFields = [],
  showIn = 'form',
  formDataTable = {},
  columnsTable=[]
}: SubTableInputProps) => {
  const [showPicker, setShowPicker] = useState(false);
  const [subTable, setSubTable] = useState<SubTable | null>(null);
  const [filteredValues, setFilteredValues] = useState<SubTableValue[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Obtener la subtabla basada en dataDef
  useEffect(() => {
    const loadSubTable = async () => {
      if (!field.dataDef) {
        console.error('SubTbInput: dataDef no definido para el campo', field.formFieldID);
        return;
      }

      // Limpiar comillas del dataDef si las tiene
      const cleanDataDef = (field.dataDef as string).replaceAll('"', '');
      
      setLoading(true);
      try {
      console.log('🔍 SubTbInput: showIn:', showIn);

        console.log(`SubTbInput: Cargando subtabla ${cleanDataDef} para campo ${field.formFieldID}`);
        const result = await dbService.getSubTableById(cleanDataDef);
        
        if (result.success && result.data) {
          const subTableData = result.data as SubTable;
          setSubTable(subTableData);
          console.log(`SubTbInput: Subtabla ${cleanDataDef} cargada con ${subTableData.subTableValue.length} valores`);
          
          // Aplicar filtros si hay parent
          applyFilters(subTableData);
        } else {
          console.error(`SubTbInput: Error cargando subtabla ${cleanDataDef}:`, result.error);
        }
      } catch (error) {
        console.error(`SubTbInput: Error cargando subtabla ${cleanDataDef}:`, error);
      } finally {
        setLoading(false);
      }
    };

    loadSubTable();
  }, [field.dataDef, field.formFieldID]);
  useEffect(() => {
    console.log('🔍 SubTbInput: formDataTable:', formDataTable);
    console.log('🔍 SubTbInput: columnsTable:', columnsTable);
    if(subTable && formDataTable && showIn === 'table'){
      applyFilters(subTable);
    }
  }, [formDataTable]);
  // Función para aplicar filtros basados en el campo padre
  const applyFilters = (subTableData: SubTable) => {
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
        console.log(`SubTbInput: No se encontró campo padre con dataDef "${subTableData.parent}"`);
        setFilteredValues([]);
        return;
      }
      console.log('🔍 SubTbInput: parentField:', parentField);
      console.log('🔍 SubTbInput: formDataTable:', formDataTable);
      const parentFieldData = formDataTable[parentField.fieldRef];
      console.log('🔍 SubTbInput: parentFieldData:', parentFieldData);
      if (!parentFieldData || parentFieldData.length === 0) {
        // No hay valor seleccionado en el campo padre
        console.log(`SubTbInput: No hay valor seleccionado en campo padre ${parentField.fieldRef} (${subTableData.parent})`);
        setFilteredValues([]);
        return;
      }
      
      // Convertir el string a array de números (ej: "11|12" -> [11, 12])
      const parentValues = parentFieldData.split('|').map((val: string) => parseInt(val.trim())).filter((val: number) => !isNaN(val));
      console.log(`SubTbInput: Filtrando por parent ${subTableData.parent} = ${parentValues} (${parentField.fieldRef})`);
      
      // Filtrar valores que tengan parentID igual a cualquiera de los valores seleccionados
      const filtered = subTableData.subTableValue.filter(value => 
        parentValues.includes(value.parentID)
      );

      console.log(`SubTbInput: ${filtered.length} valores filtrados de ${subTableData.subTableValue.length} totales`);
      setFilteredValues(filtered);
    }else if (showIn === 'form') {
      if (!subTableData.parent) {
        // No hay parent, mostrar todos los valores
        setFilteredValues(subTableData.subTableValue);
        return;
      }
  
      // Buscar el campo padre que tenga dataDef igual al parent de esta subtabla
      const parentField = allFormFields.find(formField => {
        console.log('🔍 Buscando campo padre:', formField.dataDef, 'vs', subTableData.parent);
        return formField.dataDef === subTableData.parent;
      });
  
      if (!parentField) {
        console.log(`SubTbInput: No se encontró campo padre con dataDef "${subTableData.parent}"`);
        setFilteredValues([]);
        return;
      }
  
      const parentFieldData = formValues[parentField.formFieldID];
      if (!parentFieldData || !parentFieldData.value) {
        // No hay valor seleccionado en el campo padre
        console.log(`SubTbInput: No hay valor seleccionado en campo padre ${parentField.formFieldID} (${subTableData.parent})`);
        setFilteredValues([]);
        return;
      }
  
      const parentValue = parentFieldData.value;
      console.log(`SubTbInput: Filtrando por parent ${subTableData.parent} (${parentField.formFieldID}) = ${parentValue}`);
  
      // Filtrar valores que tengan parentID igual al valor seleccionado
      const filtered = subTableData.subTableValue.filter(value => 
        value.parentID === parentValue
      );
  
      console.log(`SubTbInput: ${filtered.length} valores filtrados de ${subTableData.subTableValue.length} totales`);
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

  // Función para obtener el valor seleccionado
  const getSelectedValue = () => {
    if (!subTable || !value) return null;
    
    console.log(`SubTbInput: Buscando valor seleccionado para ${field.formFieldID}`);
    console.log(`  Valor actual: ${value} (tipo: ${typeof value})`);
    console.log(`  Subtabla tiene ${subTable.subTableValue.length} valores`);
    
    const selectedValue = subTable.subTableValue.find(v => v.recordID === value);
    
    if (selectedValue) {
      console.log(`  ✅ Valor encontrado: ${selectedValue.description} (recordID: ${selectedValue.recordID})`);
      // Modificar el valor para incluir la descripción
      selectedValue.toString = () => selectedValue.description;
    } else {
      console.log(`  ❌ No se encontró valor con recordID ${value}`);
      console.log(`  Valores disponibles:`, subTable.subTableValue.map(v => `${v.recordID}: ${v.description}`));
    }
    
    return selectedValue;
  };

  const selectedValue = getSelectedValue();

  const handleCloseModal = () => {
    setShowPicker(false);
    setSearchTerm('');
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
          {loading ? 'Cargando...' : 
           selectedValue ? selectedValue.description : 
           `Seleccionar ${field.description.toLowerCase()}`}
        </Text>
      </TouchableOpacity>

      <Modal visible={showPicker} transparent animationType="slide">
        <View style={[commonStyles.modalOverlay, { justifyContent: 'center' }]}>
          <View style={styles.pickerContainer}>
            <View style={styles.header}>
              <Text style={commonStyles.modalTitle}>
                Seleccionar {field.description}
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
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={commonStyles.listItem}
                    onPress={() => {
                      onChange(item.recordID);
                      setShowPicker(false);
                    }}
                  >
                    <Text style={commonStyles.listItemText}>{item.description}</Text>
                  </TouchableOpacity>
                )}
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
}); 