import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, FlatList, StyleSheet, TextInput } from 'react-native';
import { PersonInputProps, commonStyles } from '../common';
import { CONFIG } from '../../../../config';

export const PersonInput: React.FC<PersonInputProps> = ({ 
  field, 
  value, 
  onChange, 
  error, 
  persons 
}) => {
  const [showPicker, setShowPicker] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  console.log(`PersonInput: Procesando campo ${field.formFieldID}`);
  console.log(`  Valor actual: ${value} (tipo: ${typeof value})`);
  console.log(`  Personas disponibles: ${persons.length}`);
  
  const selectedPerson = persons.find(p => p.personID === value);
  
  if (selectedPerson) {
    console.log(`  ✅ Persona encontrada: ${selectedPerson.fullName} (personID: ${selectedPerson.personID})`);
    // Modificar el toString para que muestre el nombre completo
    selectedPerson.toString = () => selectedPerson.fullName;
  } else {
    console.log(`  ❌ No se encontró persona con personID ${value}`);
    console.log(`  Personas disponibles:`, persons.map(p => `${p.personID}: ${p.fullName}`));
  }

  // Filtrar personas por término de búsqueda
  const getFilteredPersons = () => {
    if (!searchTerm.trim()) {
      return persons;
    }
    
    return persons.filter(person => 
      person.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      person.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      person.lastName.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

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
      >
        <Text style={commonStyles.buttonText}>
          {selectedPerson ? selectedPerson.fullName : 'Seleccionar persona'}
        </Text>
      </TouchableOpacity>

      <Modal visible={showPicker} transparent animationType="slide">
        <View style={[commonStyles.modalOverlay, { justifyContent: 'center' }]}>
          <View style={styles.personPickerContainer}>
            <View style={styles.header}>
              <Text style={commonStyles.modalTitle}>Seleccionar Persona</Text>
              <TouchableOpacity onPress={handleCloseModal}>
                <Text style={styles.closeButton}>✕</Text>
              </TouchableOpacity>
            </View>
            
            <TextInput
              style={styles.searchInput}
              placeholder="Buscar persona..."
              placeholderTextColor={CONFIG.COLORS.gray}
              value={searchTerm}
              onChangeText={setSearchTerm}
            />
            
            <FlatList
              data={getFilteredPersons()}
              keyExtractor={(item) => item.personID.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={commonStyles.listItem}
                  onPress={() => {
                    onChange(item.personID);
                    setShowPicker(false);
                  }}
                >
                  <Text style={commonStyles.listItemText}>{item.fullName}</Text>
                </TouchableOpacity>
              )}
            />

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
  personPickerContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    paddingTop: 10,
    margin: 20,
    maxHeight: '70%',
    minWidth: 300,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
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
    marginBottom: 15,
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
}); 