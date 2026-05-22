import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  ActivityIndicator,
  SafeAreaView,
  StatusBar
} from 'react-native';
import { CONFIG } from '../config';
import { dbService } from '../services/DatabaseService';
import { StorageService } from '../storage/StorageService';
import { EditFormResponseScreenProps, FormField, Person, ValidationError, FormResDetail, FormResponse } from '../types';
import { getDynamicPadding } from '../utils/SafeAreaUtils';
import { shouldShowField, getDependentFields, formatFieldValueForLog } from '../components/form/components/common/utils';
import {
  TextInput_,
  NumberInput,
  CommentInput,
  BooleanInput,
  DateInput,
  PersonInput,
  TableInput,
  GpsInput,
  PolyInput,
  ScriptInput,
  SubTbInput,
  SubTbMInput,
  PhotoInput,
  setTableNavigation,
  setGpsNavigation,
  setPolyNavigation,
  isValidPolyValue,
} from '../components/form';

const EditFormResponseScreen: React.FC<EditFormResponseScreenProps> = ({ route, navigation }) => {
  const { formID, idFormRes, title } = route.params;
  
  const [formFields, setFormFields] = useState<FormField[]>([]);
  const [persons, setPersons] = useState<Person[]>([]);
  const [formValues, setFormValues] = useState<{[key: string]: {field: FormField, value: any}}>({});
  const [responseDetails, setResponseDetails] = useState<FormResDetail[]>([]);
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [loading, setLoading] = useState(true);
  const scrollViewRef = useRef<ScrollView | null>(null);

  useEffect(() => {
    loadFormData();
    // Configurar navegación para los componentes de tabla y GPS
    setTableNavigation(navigation);
    setGpsNavigation(navigation);
    setPolyNavigation(navigation);
  }, [formID, idFormRes, navigation]);

  // Efecto para restaurar la posición del scroll
  useEffect(() => {
    if (!loading && formFields.length > 0) {
      const restoreScrollPosition = async () => {
        try {
          const numericFormID = typeof formID === 'string' ? parseInt(formID) : formID;
          const scrollY = await StorageService.getFormScrollPosition(numericFormID);
          
          if (scrollY !== null && scrollViewRef.current) {
            // Usar requestAnimationFrame para asegurar que el layout esté listo
            requestAnimationFrame(() => {
              if (scrollViewRef.current) {
                console.log('Restaurando scroll a posición:', scrollY);
                scrollViewRef.current.scrollTo({ y: scrollY, animated: false });
              }
            });
          }
        } catch (error) {
          console.error('Error restaurando posición del scroll:', error);
        }
      };

      restoreScrollPosition();
    }
  }, [loading, formFields.length, formID]);

  // Restaurar valores del almacenamiento cuando se regresa a la pantalla
  useEffect(() => {
    const restoreFormValues = async () => {
      try {
        const savedValues = await StorageService.getFormValues(formID);
        if (savedValues && Object.keys(savedValues).length > 0) {
          console.log('EditFormResponseScreen: Restaurando valores del almacenamiento:', Object.keys(savedValues));
          
          // Mapear los valores guardados a la estructura correcta
          const restoredValues: {[key: string]: {field: FormField, value: any}} = {};
          
          Object.entries(savedValues).forEach(([fieldID, data]) => {
            const field = formFields.find(f => f.formFieldID === fieldID);
            if (field) {
              if (data && typeof data === 'object' && 'field' in data && 'value' in data) {
                // Estructura: {field: FormField, value: any}
                restoredValues[fieldID] = data as {field: FormField, value: any};
              } else {
                // Estructura simple: {[key: string]: any}
                restoredValues[fieldID] = { field, value: data };
              }
            }
          });
          
          if (Object.keys(restoredValues).length > 0) {
            setFormValues(prev => ({ ...prev, ...restoredValues }));
            console.log('EditFormResponseScreen: Valores restaurados exitosamente');
          }
        }
      } catch (error) {
        console.error('EditFormResponseScreen: Error restaurando valores:', error);
      }
    };

    // Solo restaurar si ya tenemos los campos cargados
    if (formFields.length > 0) {
      restoreFormValues();
    }
  }, [formFields, formID]);

  const loadFormData = async () => {
    try {
      setLoading(true);
      
      // Cargar campos del formulario
      const fieldsResult = await dbService.getFormFields(formID);
      if (fieldsResult.success && fieldsResult.data) {
        const fields = fieldsResult.data as FormField[];
        const sortedFields = fields.sort((a, b) => a.orden - b.orden);
        setFormFields(sortedFields);
        console.log(`✅ Cargados ${sortedFields.length} campos para formulario ${formID}`);
      } else {
        console.error('❌ Error cargando campos:', fieldsResult.error);
        Alert.alert('Error', 'Error al cargar los campos del formulario');
        navigation.goBack();
        return;
      }

      // Cargar personas (para campos de tipo PERSON)
      const personsResult = await dbService.getPersons();
      if (personsResult.success && personsResult.data) {
        setPersons(personsResult.data as Person[]);
      } else {
        setPersons([]);
      }

      // Cargar detalles de la respuesta existente
      const detailsResult = await dbService.getFormResponseDetails(idFormRes);
      if (detailsResult.success && detailsResult.data) {
        setResponseDetails(detailsResult.data as FormResDetail[]);
        console.log(`✅ Cargados ${detailsResult.data.length} detalles para respuesta ${idFormRes}`);
        
        // Mapear los valores de la respuesta a los campos del formulario
        const initialValues: {[key: string]: {field: FormField, value: any}} = {};
        
        const fields = fieldsResult.data as FormField[];
        const sortedFields = fields.sort((a, b) => a.orden - b.orden);
        
        sortedFields.forEach((field: FormField) => {
          const detail = detailsResult.data.find((d: FormResDetail) => d.FormFieldID === field.formFieldID);
          
          if (detail) {
            let value = detail.Value;
            const rawLen = typeof detail.Value === 'string' ? detail.Value.length : 0;
            console.log(
              `🔄 Procesando campo ${field.formFieldID} (${field.dataType}): valor raw ${rawLen} caracteres`,
            );

            // Convertir valor según el tipo de campo
            switch (field.dataType) {
              case 'Table':
                try {
                  if (detail.Value && detail.Value !== '[object Object]') {
                    value = JSON.parse(detail.Value);
                    const nRec = Array.isArray((value as { records?: unknown[] })?.records)
                      ? (value as { records: unknown[] }).records.length
                      : 0;
                    console.log(`  ✅ Table ${field.formFieldID} parseada: ${nRec} registros`);
                  } else {
                    console.log(`  ⚠️ Valor Table inválido, usando vacío`);
                    value = [];
                  }
                } catch (error) {
                  console.log(`  ❌ Error parseando JSON Table:`, error);
                  value = [];
                }
                break;
              case 'Bool':
                value = detail.Value === 'true';
                break;
              case 'Num':
                value = parseFloat(detail.Value) || 0;
                break;
              case 'Date':
                // Mantener el formato YYYY-MM-DD
                value = detail.Value;
                break;
              case 'Ent':
                // Para campos de tipo Ent (como PERSON), convertir a número
                if (field.dataDef === 'PERSON') {
                  value = parseInt(detail.Value) || 0;
                  console.log(`  ✅ Campo PERSON convertido: "${detail.Value}" → ${value} (número)`);
                } else {
                  // Para otros tipos Ent, mantener como string
                  value = detail.Value;
                }
                break;
              case 'SubTb':
                // Para campos SubTb, convertir a número
                value = parseInt(detail.Value) || 0;
                console.log(`  ✅ Campo SubTb convertido: "${detail.Value}" → ${value} (número)`);
                break;
              case 'SubTbM':
                // Para campos SubTbM, mantener como string (puede contener múltiples valores separados por |)
                value = detail.Value || '';
                console.log(`  ✅ Campo SubTbM mantenido como string: "${detail.Value}"`);
                break;
              default:
                // Para el resto, mantener como string
                value = detail.Value;
                break;
            }
            
            initialValues[field.formFieldID] = { field, value };
            console.log(
              `  📝 Valor final ${field.formFieldID}:`,
              formatFieldValueForLog(field.dataType, value),
              `(${typeof value})`,
            );
          }
        });
        
        setFormValues(initialValues);
        console.log('✅ Valores iniciales cargados:', Object.keys(initialValues));
        
        // Restaurar valores temporales del almacenamiento si existen
        try {
          const savedValues = await StorageService.getFormValues(formID);
          if (savedValues && Object.keys(savedValues).length > 0) {
            console.log('EditFormResponseScreen: Restaurando valores temporales del almacenamiento:', Object.keys(savedValues));
            
            // Mapear los valores guardados a la estructura correcta
            const restoredValues: {[key: string]: {field: FormField, value: any}} = {};
            
            Object.entries(savedValues).forEach(([fieldID, data]) => {
              const field = sortedFields.find(f => f.formFieldID === fieldID);
              if (field) {
                if (data && typeof data === 'object' && 'field' in data && 'value' in data) {
                  // Estructura: {field: FormField, value: any}
                  restoredValues[fieldID] = data as {field: FormField, value: any};
                } else {
                  // Estructura simple: {[key: string]: any}
                  restoredValues[fieldID] = { field, value: data };
                }
              }
            });
            
            if (Object.keys(restoredValues).length > 0) {
              setFormValues(prev => ({ ...prev, ...restoredValues }));
              console.log('EditFormResponseScreen: Valores temporales restaurados exitosamente');
            }
          }
        } catch (error) {
          console.error('EditFormResponseScreen: Error restaurando valores temporales:', error);
        }
      } else {
        console.error('❌ Error cargando detalles de respuesta:', detailsResult.error);
        Alert.alert('Error', 'Error al cargar los datos de la respuesta');
        navigation.goBack();
        return;
      }

    } catch (error) {
      console.error('Error en loadFormData:', error);
      Alert.alert('Error', 'Error al cargar los datos del formulario');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = (fieldID: string, value: any) => {
    const field = formFields.find(f => f.formFieldID === fieldID);
    if (!field) return;

    console.log(
      `EditFormResponseScreen: handleFieldChange - ${fieldID}:`,
      formatFieldValueForLog(field.dataType, value),
    );

    setFormValues(prev => {
      const newValues = {
        ...prev,
        [fieldID]: { field, value }
      };
      
      // Obtener campos dependientes que deben ocultarse
      const dependentFields = getDependentFields(fieldID, formFields);
      console.log(`EditFormResponseScreen: Campos dependientes de ${fieldID}:`, dependentFields);
      
      // Limpiar valores de campos dependientes que ahora están ocultos
      const cleanedValues = { ...newValues };
      dependentFields.forEach(depFieldId => {
        const depField = formFields.find(f => f.formFieldID === depFieldId);
        if (depField) {
          const shouldShow = shouldShowField(depField, newValues);
          if (!shouldShow) {
            console.log(`EditFormResponseScreen: Limpiando campo dependiente ${depFieldId} porque está oculto`);
            delete cleanedValues[depFieldId];
          }
        }
      });
      
      console.log('EditFormResponseScreen: Nuevos formValues:', Object.keys(cleanedValues));
      
      // Guardar automáticamente en el almacenamiento
      StorageService.saveFormValues(formID, cleanedValues).then(success => {
        if (success) {
          console.log('EditFormResponseScreen: Valores guardados en almacenamiento');
        } else {
          console.error('EditFormResponseScreen: Error guardando valores en almacenamiento');
        }
      });
      
      return cleanedValues;
    });

    // Limpiar error de este campo si existe
    setErrors(prev => prev.filter(error => error.fieldID !== fieldID));
  };

  const validateForm = (): boolean => {
    const newErrors: ValidationError[] = [];

    formFields.forEach(field => {
      // Solo validar campos que están visibles
      const shouldShow = shouldShowField(field, formValues);
      if (!shouldShow) {
        console.log(`EditFormResponseScreen: Saltando validación para campo oculto ${field.formFieldID}`);
        return; // Saltar este campo si está oculto
      }
      
      if (field.requiered) {
        const fieldData = formValues[field.formFieldID];
        const value = fieldData?.value;

        if (field.dataType === 'POLY' || field.dataType === 'Poly') {
          if (!isValidPolyValue(value)) {
            newErrors.push({
              fieldID: field.formFieldID,
              message: `${field.description}: registre un polígono cerrado con al menos 3 puntos`,
            });
          }
        } else if (value === undefined || value === null || value === '') {
          newErrors.push({
            fieldID: field.formFieldID,
            message: `${field.description} es requerido`,
          });
        }
        
        // Validación específica para booleanos
        if (field.dataType === 'Bool' && value !== true && value !== false) {
          newErrors.push({
            fieldID: field.formFieldID,
            message: `Debe seleccionar una opción para ${field.description}`
          });
        }
        
        // Validación específica para tablas
        if (field.dataType === 'Table') {
          if (!value || !value.records || value.records.length === 0) {
            newErrors.push({
              fieldID: field.formFieldID,
              message: `${field.description} debe tener al menos un registro`
            });
          }
        }
      }
    });

    setErrors(newErrors);
    return newErrors.length === 0;
  };

  const handleUpdate = async () => {
    if (!validateForm()) {
      Alert.alert('Formulario incompleto', 'Por favor complete todos los campos requeridos');
      return;
    }

    setLoading(true);

    try {
      // Crear array de FormResDetail actualizados
      const detailsData: Array<{FormID: number, FormFieldID: string, Value: string}> = [];
      
      formFields.forEach(field => {
        // Solo guardar campos que están visibles
        const shouldShow = shouldShowField(field, formValues);
        if (!shouldShow) {
          console.log(`EditFormResponseScreen: Saltando guardado para campo oculto ${field.formFieldID}`);
          return; // Saltar este campo si está oculto
        }
        
        const fieldData = formValues[field.formFieldID];
        const value = fieldData?.value;
        
        if (value !== undefined && value !== null && value !== '') {
          let stringValue = '';
          
          // Convertir valor a string según el tipo de campo
          switch (field.dataType) {
            case 'Table':
              // Para tablas, convertir el objeto a JSON string
              if (value && typeof value === 'object') {
                stringValue = JSON.stringify(value);
                const nRec = Array.isArray(value.records) ? value.records.length : 0;
                console.log(
                  `🔄 Table ${field.formFieldID}: ${nRec} registros, JSON ${stringValue.length} caracteres`,
                );
              } else {
                stringValue = '[]';
                console.log(`  ⚠️ Valor inválido Table ${field.formFieldID}, usando []`);
              }
              break;
            case 'Bool':
              // Para booleanos, convertir a "true" o "false"
              stringValue = value ? 'true' : 'false';
              break;
            case 'Date':
              // Para fechas, ya están en formato YYYY-MM-DD
              stringValue = String(value);
              break;
            case 'Num':
              // Para números, convertir a string
              stringValue = String(value);
              break;
            case 'Ent':
              // Para campos de tipo Ent (como PERSON), convertir a string
              if (field.dataDef === 'PERSON') {
                stringValue = String(value);
              } else {
                // Para otros tipos Ent, convertir a string
                stringValue = String(value);
              }
              break;
            case 'SubTb':
              // Para campos SubTb, convertir a string
              stringValue = String(value);
              break;
            case 'SubTbM':
              // Para campos SubTbM, mantener como string (ya puede contener múltiples valores separados por |)
              stringValue = String(value);
              break;
            default:
              // Para el resto, convertir a string
              stringValue = String(value);
              break;
          }
          
          detailsData.push({
            FormID: formID,
            FormFieldID: field.formFieldID,
            Value: stringValue
          });
        }
      });

      // Actualizar los detalles en la base de datos
      // Primero eliminar los detalles existentes
      await dbService.executeCustomQuery(
        'DELETE FROM FormResDetail WHERE idFormRes = ?',
        [idFormRes]
      );

      // Luego insertar los nuevos detalles
      for (const detail of detailsData) {
        await dbService.executeCustomQuery(
          'INSERT INTO FormResDetail (idFormRes, FormID, FormFieldID, Value) VALUES (?, ?, ?, ?)',
          [idFormRes, detail.FormID, detail.FormFieldID, detail.Value]
        );
      }

      console.log('✅ Respuesta actualizada exitosamente');
      
      // Limpiar valores guardados en el almacenamiento
      await Promise.all([
        StorageService.clearFormValues(formID),
        StorageService.clearFormScrollPosition(formID)
      ]);
      console.log('EditFormResponseScreen: Valores temporales y posición del scroll limpiados del almacenamiento');
      
      Alert.alert(
        'Éxito', 
        'Respuesta actualizada correctamente', 
        [
          { 
            text: 'OK', 
            onPress: () => navigation.goBack() 
          }
        ]
      );

    } catch (error) {
      console.error('Error en handleUpdate:', error);
      Alert.alert(
        'Error', 
        'Error inesperado al actualizar la respuesta', 
        [
          { text: 'OK' }
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    Alert.alert(
      'Cancelar',
      '¿Está seguro que desea cancelar? Se perderán todos los cambios realizados.',
      [
        { text: 'No', style: 'cancel' },
        { 
          text: 'Sí, cancelar', 
          onPress: async () => {
            // Limpiar valores guardados en el almacenamiento
            await Promise.all([
              StorageService.clearFormValues(formID),
              StorageService.clearFormScrollPosition(formID)
            ]);
            console.log('EditFormResponseScreen: Valores temporales y posición del scroll limpiados al cancelar');
            navigation.goBack();
          }
        }
      ]
    );
  };

  const renderField = (field: FormField) => {
    const fieldData = formValues[field.formFieldID];
    const value = fieldData?.value;
    const error = errors.find(e => e.fieldID === field.formFieldID)?.message;
    
    // Verificar si el campo debe mostrarse basado en la condición when
    const shouldShow = shouldShowField(field, formValues);
    if (!shouldShow) {
      return null; // No renderizar el campo si no debe mostrarse
    }
    
    const onChange = (newValue: any) => handleFieldChange(field.formFieldID, newValue);

    // Determinar qué componente renderizar basado en dataType y dataDef
    switch (field.dataType) {
      case 'Text':
        return (
          <TextInput_
            key={field.formFieldID}
            field={field}
            value={value}
            onChange={onChange}
            error={error}
          />
        );
        
      case 'Num':
        return (
          <NumberInput
            key={field.formFieldID}
            field={field}
            value={value}
            onChange={onChange}
            error={error}
          />
        );
        
      case 'Cmt':
        return (
          <CommentInput
            key={field.formFieldID}
            field={field}
            value={value}
            onChange={onChange}
            error={error}
          />
        );
        
      case 'Bool':
        return (
          <BooleanInput
            key={field.formFieldID}
            field={field}
            value={value}
            onChange={onChange}
            error={error}
          />
        );
        
      case 'Date':
        return (
          <DateInput
            key={field.formFieldID}
            field={field}
            value={value}
            onChange={onChange}
            error={error}
          />
        );
        
      case 'Ent':
        if (field.dataDef === 'PERSON') {
          return (
            <PersonInput
              key={field.formFieldID}
              field={field}
              value={value}
              onChange={onChange}
              error={error}
              persons={persons}
            />
          );
        }
        // Si no es PERSON, tratar como texto
        return (
          <TextInput_
            key={field.formFieldID}
            field={field}
            value={value}
            onChange={onChange}
            error={error}
          />
        );
        
      case 'Table':
        return (
          <TableInput
            key={field.formFieldID}
            field={field}
            value={value}
            onChange={onChange}
            error={error}
            persons={persons}
          />
        );
        
      case 'Gps':
        return (
          <GpsInput
            key={field.formFieldID}
            field={field}
            value={value}
            onChange={onChange}
            error={error}
          />
        );

      case 'Poly':
      case 'POLY':
        return (
          <PolyInput
            key={field.formFieldID}
            field={field}
            value={value}
            onChange={onChange}
            error={error}
          />
        );

      case 'Script': {
        const scriptCtx: Record<string, unknown> = {};
        Object.entries(formValues).forEach(([k, entry]) => {
          if (entry && typeof entry === 'object' && 'value' in entry) {
            scriptCtx[k] = (entry as { value: unknown }).value;
          }
        });
        return (
          <ScriptInput
            key={field.formFieldID}
            field={field}
            value={value}
            onChange={onChange}
            error={error}
            valueContext={scriptCtx}
          />
        );
      }

      case 'SubTb':
        return (
          <SubTbInput
            key={field.formFieldID}
            field={field}
            value={value}
            onChange={onChange}
            error={error}
            formValues={formValues}
            allFormFields={formFields}
          />
        );
        
      case 'SubTbM':
        return (
          <SubTbMInput
            key={field.formFieldID}
            field={field}
            value={value}
            onChange={onChange}
            error={error}
            formValues={formValues}
            allFormFields={formFields}
          />
        );
        
      case 'Fhoto':
      case 'Photo':
        return (
          <PhotoInput
            key={field.formFieldID}
            field={field}
            value={value}
            onChange={onChange}
            error={error}
          />
        );
        
      default:
        // Tipo no reconocido, mostrar como texto
        return (
          <TextInput_
            key={field.formFieldID}
            field={field}
            value={value}
            onChange={onChange}
            error={error}
          />
        );
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={CONFIG.COLORS.primary} />
        <Text style={styles.loadingText}>Cargando respuesta...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{title}</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Formulario */}
      <ScrollView 
        ref={scrollViewRef}
        style={styles.formContainer} 
        showsVerticalScrollIndicator={false}
        onMomentumScrollEnd={(event) => {
          const numericFormID = typeof formID === 'string' ? parseInt(formID) : formID;
          const scrollY = event.nativeEvent.contentOffset.y;
          console.log('Guardando posición del scroll:', scrollY);
          StorageService.saveFormScrollPosition(numericFormID, scrollY)
            .catch(error => console.error('Error guardando posición del scroll:', error));
        }}
      >
        <View style={styles.formContent}>
          <Text style={styles.formTitle}>Editar Respuesta</Text>
          <Text style={styles.formSubtitle}>
            Respuesta #{idFormRes} • {formFields.length} campos
          </Text>
          
          {formFields.map(field => renderField(field))}
        </View>
      </ScrollView>

      {/* Botones de acción */}
      <View style={styles.actionContainer}>
        <TouchableOpacity 
          style={styles.updateButton} 
          onPress={handleUpdate}
        >
          <Text style={styles.updateButtonText}>Actualizar</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.cancelButton} 
          onPress={handleCancel}
        >
          <Text style={styles.cancelButtonText}>Cancelar</Text>
        </TouchableOpacity>
        
        
      </View>
    </View>
  </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: getDynamicPadding().header.top,
    paddingBottom: getDynamicPadding().header.bottom,
    paddingHorizontal: 20,
    backgroundColor: CONFIG.COLORS.primary,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  formContainer: {
    flex: 1,
  },
  formContent: {
    padding: 20,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: CONFIG.COLORS.secondaryText,
    marginBottom: 8,
  },
  formSubtitle: {
    fontSize: 16,
    color: CONFIG.COLORS.gray,
    marginBottom: 30,
  },
  actionContainer: {
    flexDirection: 'row',
    padding: 20,
    paddingBottom: getDynamicPadding().action.bottom,
    backgroundColor: '#FFFFFF',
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
  updateButton: {
    flex: 1,
    padding: 16,
    backgroundColor: CONFIG.COLORS.success,
    borderRadius: 8,
    alignItems: 'center',
  },
  updateButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
});

export default EditFormResponseScreen; 