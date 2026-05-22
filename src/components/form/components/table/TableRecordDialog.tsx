import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Alert
} from 'react-native';
import { CONFIG } from '../../../../config';
import { Person, FormFieldTable } from '../../../../types';
import {
  TableRecord,
  commonStyles,
  validateRecord
} from '../common';
import {
  TextInput_,
  NumberInput,
  CommentInput,
  BooleanInput,
  DateInput,
  PersonInput,
  PhotoInput,
  SubTbInput,
  SubTbMInput,
  SignInput,
  GpsInput,
  ScriptInput,
  SqlInput,
  OptionInput
} from '../../../form/components';

interface TableRecordDialogProps {
  visible: boolean;
  isEditing: boolean;
  record: TableRecord;
  columns: FormFieldTable[];
  persons: Person[];
  formValues?: { [key: string]: { field: any, value: any } };
  allFormFields?: any[];
  onSave: (record: TableRecord) => void;
  onCancel: () => void;
}

export const TableRecordDialog: React.FC<TableRecordDialogProps> = ({
  visible,
  isEditing,
  record,
  columns,
  persons,
  formValues = {},
  allFormFields = [],
  onSave,
  onCancel
}) => {
  const [formData, setFormData] = useState<TableRecord>(() => {
    // Crear una copia profunda del registro
    const initialData = JSON.parse(JSON.stringify(record));

    // Inicializar todos los campos según su tipo
    columns.forEach(column => {
      const currentValue = initialData[column.fieldRef];

      switch (column.dataType) {
        case 'Bool':
          // Asegurar que sea booleano
          initialData[column.fieldRef] = !isEditing && currentValue === undefined ?
            false : Boolean(currentValue);
          break;
        case 'Num':
          // Asegurar que sea número
          initialData[column.fieldRef] = currentValue === undefined ?
            0 : Number(currentValue);
          break;
        case 'Date':
          // Mantener como string pero asegurar que existe
          initialData[column.fieldRef] = currentValue || '';
          break;
        case 'Ent':
          if (column.dataDef === 'PERSON' || column.dataDef === 'PERSONA') {
            // Para campos de persona, asegurar que sea número
            initialData[column.fieldRef] = currentValue === undefined ?
              0 : Number(currentValue);
          }
          break;
        default:
          // Para otros tipos, asegurar que al menos sea string vacío
          initialData[column.fieldRef] = currentValue || '';
      }
    });

    console.log('Estado inicial del formulario:', {
      isEditing,
      initialData,
      originalRecord: record
    });

    return initialData;
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [showIn, setShowIn] = useState<'form' | 'table'>('table');

  useEffect(() => {
    // Mantener la lógica de inicialización de campos booleanos
    const updatedData = { ...record };
    columns.forEach(column => {
      if (column.dataType === 'Bool') {
        // Asegurarse de que el valor sea booleano
        updatedData[column.fieldRef] = Boolean(updatedData[column.fieldRef]);
        if (!isEditing && updatedData[column.fieldRef] === undefined) {
          updatedData[column.fieldRef] = false;
        }
      }
    });
    setFormData(updatedData);
    setErrors([]);
  }, [record, columns, isEditing]);

  const handleFieldChange = (fieldRef: string, value: any) => {
    console.log('handleFieldChange - antes:', {
      fieldRef,
      value,
      valueType: typeof value,
      currentFormData: formData
    });

    setFormData(prev => {
      // Encontrar la definición de la columna
      const column = columns.find(col => col.fieldRef === fieldRef);
      if (!column) return prev;

      // Procesar el valor según el tipo de campo
      let processedValue = value;
      switch (column.dataType) {
        case 'Bool':
          processedValue = Boolean(value);
          break;
        case 'Num':
          processedValue = value === '' ? 0 : Number(value);
          break;
        case 'Ent':
          if (column.dataDef === 'PERSON' || column.dataDef === 'PERSONA') {
            processedValue = value === '' ? 0 : Number(value);
          }
          break;
        case 'Sql':
          // Para campos SQL, asegurarnos de que el valor sea string
          processedValue = value === null || value === undefined ? '' : String(value);
          break;
        default:
          processedValue = value === null || value === undefined ? '' : value;
      }

      const newData = {
        ...prev,
        [fieldRef]: processedValue
      };

      console.log('handleFieldChange - después:', {
        fieldRef,
        originalValue: value,
        processedValue,
        newData
      });

      return newData;
    });

    // Limpiar errores al cambiar un campo
    setErrors([]);
  };

  const handleSave = () => {
    // Validar todos los campos requeridos y tipos de datos
    const validationErrors = validateRecord(formData, columns);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    // Crear una copia limpia de los datos
    const cleanData = { ...formData };

    // Asegurar que todos los campos tengan valores válidos según su tipo
    columns.forEach(column => {
      const value = cleanData[column.fieldRef];

      switch (column.dataType) {
        case 'Bool':
          cleanData[column.fieldRef] = Boolean(value);
          break;
        case 'Num':
          cleanData[column.fieldRef] = value === '' || value === undefined ? 0 : Number(value);
          break;
        case 'Date':
          cleanData[column.fieldRef] = value || '';
          break;
        case 'Ent':
          if (column.dataDef === 'PERSON' || column.dataDef === 'PERSONA') {
            cleanData[column.fieldRef] = value === '' || value === undefined ? 0 : Number(value);
          }
          break;
        case 'Sql':
          // Para campos SQL, asegurarnos de que el valor sea string y no esté vacío
          cleanData[column.fieldRef] = value === null || value === undefined ? '' : String(value);
          break;
        default:
          cleanData[column.fieldRef] = value === null || value === undefined ? '' : String(value);
      }
    });

    console.log('Guardando registro:', {
      isEditing,
      originalData: formData,
      cleanData
    });

    onSave(cleanData);
  };

  const handleCancel = () => {
    Alert.alert(
      'Cancelar',
      '¿Está seguro que desea cancelar? Se perderán todos los cambios.',
      [
        { text: 'No', style: 'cancel' },
        { text: 'Sí, cancelar', onPress: onCancel }
      ]
    );
  };

  // Función para evaluar condiciones when
  const evaluateWhenCondition = (whenCondition: string | null, formData: TableRecord): boolean => {
    if (!whenCondition) return true;

    let expression = whenCondition.replace(/\{(\w+)\}==(\d+)/g, (_, fieldName, expectedValue) => {
      const fieldValue = formData[fieldName];
      let actualValue: number;

      // Para campos booleanos, convertir true a 1 y false a 0
      if (typeof fieldValue === "boolean") {
        actualValue = fieldValue ? 1 : 0;
      } else if (!isNaN(Number(fieldValue))) {
        actualValue = Number(fieldValue);
      } else {
        actualValue = 0;
      }

      // 🔍 Mantener tus logs
      console.log("Evaluando condición:", {
        fieldName,
        expectedValue,
        fieldValue,
        formData,
      });

      console.log("Evaluación detallada:", {
        fieldValue,
        typeof: typeof fieldValue,
        actualValue,
        expectedNumValue: Number(expectedValue),
        shouldShow: actualValue === Number(expectedValue),
      });

      return `${actualValue}==${expectedValue}`;
    });

    console.log("Expresión final generada:", expression);

    try {
      const result = Function(`"use strict"; return (${expression});`)();
      console.log("Resultado evaluación:", result);
      return result;
    } catch (error) {
      return true;
    }

  };
  const renderField = (column: FormFieldTable) => {
    console.log('Renderizando campo:', {
      fieldRef: column.fieldRef,
      when: column.when,
      formData
    });

    // Evaluar si el campo debe mostrarse basado en la condición when
    const shouldShowField = evaluateWhenCondition(column.when, formData);
    console.log('campo', column.fieldRef, 'shouldShowField', shouldShowField);
    // Si el campo no debe mostrarse, retornar null
    if (!shouldShowField) {
      console.log(`Campo ${column.fieldRef} oculto debido a condición when`);
      return null;
    }

    const value = formData[column.fieldRef];
    const fieldError = errors.find(error => error.includes(column.description));

    const fieldProps = {
      field: {
        formFieldID: column.fieldRef,
        description: column.description,
        dataType: column.dataType,
        dataDef: column.dataDef || '',
        requiered: column.requiered,
        when: column.when || '',
        valid: column.valid || '',
        orden: column.orden,
        // Campos requeridos para FormField
        id: 0,
        formID: 0,
        formDescription: ''
      },
      value: value,
      onChange: (newValue: any) => handleFieldChange(column.fieldRef, newValue),
      error: fieldError,
    };

    // Determinar qué componente renderizar basado en dataType y dataDef
    switch (column.dataType) {
      case 'Text':
        return <TextInput_ key={column.fieldRef} {...fieldProps} />;

      case 'Num':
        return <NumberInput key={column.fieldRef} {...fieldProps} />;

      case 'Cmt':
        return <CommentInput key={column.fieldRef} {...fieldProps} />;

      case 'Bool':
        return <BooleanInput key={column.fieldRef} {...fieldProps} />;

      case 'option':
      case 'Option':
        return <OptionInput key={column.fieldRef} {...fieldProps} />;
      case 'Date':
        return <DateInput key={column.fieldRef} {...fieldProps} />;

      case 'Ent':
        if (column.dataDef === 'PERSON' || column.dataDef === 'PERSONA') {
          return <PersonInput key={column.fieldRef} {...fieldProps} persons={persons} />;
        }
        // Si no es PERSON o PERSONA, tratar como texto
        return <TextInput_ key={column.fieldRef} {...fieldProps} />;

      case 'SubTb':
        return <SubTbInput key={column.fieldRef} {...fieldProps} formValues={formValues} allFormFields={allFormFields} showIn={showIn} formDataTable={formData} columnsTable={columns} />;

      case 'SubTbM':
        return <SubTbMInput key={column.fieldRef} {...fieldProps} formValues={formValues} allFormFields={allFormFields} showIn={showIn} formDataTable={formData} columnsTable={columns} />;

      case 'Fhoto':
      case 'Photo':
        return <PhotoInput key={column.fieldRef} {...fieldProps} />;

      case 'Sign':
        return <SignInput key={column.fieldRef} {...fieldProps} />;

      case 'Gps':
        return <GpsInput key={column.fieldRef} {...fieldProps} />;
      case 'Script':
        return <ScriptInput key={column.fieldRef} {...fieldProps} formData={formData}  />;
      case 'Sql':
        return <SqlInput
          key={column.fieldRef}
          {...fieldProps}
          formValues={formValues}
          allFormFields={allFormFields}
          showIn={showIn}
          formDataTable={formData}
          columnsTable={columns}
        />;

      default:
        // Tipo no reconocido, mostrar como texto
        return <TextInput_ key={column.fieldRef} {...fieldProps} />;
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {isEditing ? 'Editar Registro' : 'Nuevo Registro'}
            </Text>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={handleCancel}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Errores generales */}
          {errors.length > 0 && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorTitle}>Errores de validación:</Text>
              {errors.map((error, index) => (
                <Text key={index} style={styles.errorText}>• {error}</Text>
              ))}
            </View>
          )}

          {/* Formulario */}
          <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
            <View style={styles.formContent}>
              {columns.map(column => renderField(column))}
            </View>
          </ScrollView>

          {/* Botones de acción */}
          <View style={styles.actionContainer}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancel}
            >
              <Text style={styles.cancelButtonText}>Cancelar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleSave}
            >
              <Text style={styles.saveButtonText}>
                {isEditing ? 'Guardar' : 'Agregar'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    margin: 20,
    maxHeight: '80%',
    minWidth: 300,
    width: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: CONFIG.COLORS.secondaryText,
    flex: 1,
  },
  closeButton: {
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F0F0F0',
    borderRadius: 15,
  },
  closeButtonText: {
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
  },
  errorContainer: {
    backgroundColor: '#FFEEEE',
    padding: 16,
    margin: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FF4444',
  },
  errorTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF4444',
    marginBottom: 8,
  },
  errorText: {
    fontSize: 12,
    color: '#FF4444',
    marginBottom: 4,
  },
  formContainer: {
    maxHeight: 400,
  },
  formContent: {
    padding: 20,
  },
  actionContainer: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  cancelButtonText: {
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    padding: 16,
    backgroundColor: CONFIG.COLORS.primary,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  
}); 