import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  FlatList 
} from 'react-native';
import { CONFIG } from '../config';
import { Person, FormFieldTable } from '../types';
import { 
  TableRecord, 
  TableValue, 
  createEmptyRecord, 
  validateRecord 
} from '../components/form/components/common';
import { TableRecordDialog } from '../components/form/components/table';
import { FileService } from '../services/FileService';
import { ImageThumbnail } from '../components/ImageThumbnail';
import { isValidPolyValue, parsePoly } from '../components/form/components/poly/polyFormat';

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
  const { fieldId, fieldName, tableData, persons, formValues = {}, allFormFields = [], onUpdate } = route.params;
  const [data, setData] = useState<TableValue>(tableData);
  const [showDialog, setShowDialog] = useState(false);
  const [editingRecord, setEditingRecord] = useState<TableRecord | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // Remover el useEffect automático para evitar actualizaciones innecesarias
  // Los datos se actualizarán solo cuando el usuario interactúe explícitamente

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
            setData(updatedData);
            onUpdate(updatedData);
          }
        }
      ]
    );
  };

  const handleSaveRecord = (record: TableRecord) => {
    const errors = validateRecord(record, data.columns);
    if (errors.length > 0) {
      Alert.alert('Error de validación', errors.join('\n'));
      return;
    }

    let updatedRecords;
    if (isEditing) {
      updatedRecords = data.records.map(r => r.id === record.id ? record : r);
    } else {
      updatedRecords = [...data.records, record];
    }

    const updatedData = {
      ...data,
      records: updatedRecords
    };
    
    setData(updatedData);
    onUpdate(updatedData);
    setShowDialog(false);
    setEditingRecord(null);
  };

  const handleBack = () => {
    // Asegurar que los datos se actualicen antes de regresar
    onUpdate(data);
    navigation.goBack();
  };

  const renderColumnHeader = (column: FormFieldTable) => (
    <Text key={column.fieldRef} style={styles.columnHeader}>
      {column.description}
      {column.requiered && <Text style={styles.required}> *</Text>}
    </Text>
  );

  const renderCellValue = (record: TableRecord, column: FormFieldTable) => {
    const value = record[column.fieldRef];
    
    if (column.dataType === 'Ent' && column.dataDef === 'PERSONA') {
      const person = persons.find(p => p.personID === value);
      return person ? person.fullName : 'No seleccionado';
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

    if (column.dataType === 'Poly' || column.dataType === 'POLY') {
      if (isValidPolyValue(value)) {
        const n = parsePoly(String(value)).length;
        return `Polígono (${n} vértices)`;
      }
      return 'Sin polígono';
    }

    if (column.dataType === 'Script') {
      if (value == null || String(value).trim() === '') {
        return 'Sin resumen';
      }
      const plain = String(value).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      return plain.length > 120 ? `${plain.slice(0, 120)}…` : plain;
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