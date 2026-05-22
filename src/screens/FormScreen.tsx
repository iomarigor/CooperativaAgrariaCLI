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
import { FormScreenProps, FormField, Person, FormValue, ValidationError, FormResDetail, FormResponse } from '../types';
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

const FormScreen: React.FC<FormScreenProps> = ({ route, navigation }) => {
  const { formID, title } = route.params;
  
  const [formFields, setFormFields] = useState<FormField[]>([]);
  const [persons, setPersons] = useState<Person[]>([]);
  // Nueva estructura: guardar campo completo + valor
  const [formValues, setFormValues] = useState<{[key: string]: {field: FormField, value: any}}>({});
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [loading, setLoading] = useState(true);
  const [justSaved, setJustSaved] = useState(false);
  const scrollViewRef = useRef<ScrollView | null>(null);

  useEffect(() => {
    loadFormData();
    // Configurar navegación para los componentes de tabla y GPS
    setTableNavigation(navigation);
    setGpsNavigation(navigation);
    setPolyNavigation(navigation);
  }, [formID, navigation]);

  // Efecto separado para manejar la restauración del scroll
  useEffect(() => {
    if (!loading && formFields.length > 0) {
      const restoreScrollPosition = async () => {
        try {
          const numericFormID = typeof formID === 'string' ? parseInt(formID) : formID;
          const scrollY = await StorageService.getFormScrollPosition(numericFormID);
          
          if (scrollY !== null && scrollViewRef.current) {
            // Usar requestAnimationFrame para asegurar que el layout esté listo
            requestAnimationFrame(() => {
              //setTimeout(() => {
                if (scrollViewRef.current) {
                  console.log('Restaurando scroll a posición:', scrollY);
                  scrollViewRef.current.scrollTo({ y: scrollY, animated: false });
                }
              //}, 500);
            });
          }
        } catch (error) {
          console.error('Error restaurando posición del scroll:', error);
        }
      };

      restoreScrollPosition();
    }
  }, [loading, formFields.length, formID]);

  // Resetear justSaved cuando se navega de vuelta al formulario
  useEffect(() => {
    if (justSaved) {
      console.log('FormScreen: justSaved es true, reseteando en 1 segundo');
      const timer = setTimeout(() => {
        setJustSaved(false);
        console.log('FormScreen: justSaved reseteado a false');
      }, 1000);
      
      return () => clearTimeout(timer);
    }
  }, [justSaved]);

  // Debug: Monitorear cambios en formValues (resumen; no volcar tablas/poly completos)
  useEffect(() => {
    console.log('FormScreen: formValues actualizados:', Object.keys(formValues));
    Object.entries(formValues).forEach(([fieldID, data]) => {
      console.log(
        `  ${fieldID}: ${data.field.description} = ${formatFieldValueForLog(data.field.dataType, data.value)}`,
      );
    });
  }, [formValues]);

  // Función de debug para inspeccionar la BD (solo desarrollo)
  const debugDatabase = async () => {
    try {
      const stats = await dbService.getTableStats();
      console.log('=== ESTADÍSTICAS DE LA BD ===');
      console.log(JSON.stringify(stats.data, null, 2));
      
      const allFields = await dbService.getAllFormFields();
      if (allFields.success && allFields.data) {
        const fieldsByForm = (allFields.data as FormField[]).reduce((acc, field) => {
          if (!acc[field.formID]) acc[field.formID] = [];
          acc[field.formID].push({
            id: field.formFieldID,
            desc: field.description,
            type: field.dataType,
            orden: field.orden
          });
          return acc;
        }, {} as Record<number, any[]>);
        
        console.log('=== CAMPOS POR FORMULARIO ===');
        Object.keys(fieldsByForm).forEach(formID => {
          console.log(`Form ${formID}: ${fieldsByForm[parseInt(formID)].length} campos`);
          console.log(fieldsByForm[parseInt(formID)]);
        });
      }
    } catch (error) {
      console.error('Error en debug:', error);
    }
  };

  // Función específica para debug de subtablas
  const debugSubTables = async () => {
    try {
      // Importar la función de debug
      const { debugSubTablesIssue } = await import('../utils/DatabaseDebugger');
      await debugSubTablesIssue();
    } catch (error) {
      console.error('Error en debug de subtablas:', error);
    }
  };

  // Función helper para obtener valor de campo SubTb/SubTbM por dataDef
  const getSubTableValueByDataDef = (dataDef: string): any => {
    const fieldData = Object.values(formValues).find(fd => 
      fd.field.dataType === 'SubTb' || fd.field.dataType === 'SubTbM'
    );
    
    if (fieldData && fieldData.field.dataDef === dataDef) {
      return fieldData.value;
    }
    return null;
  };

  // Función helper para obtener todos los campos SubTb/SubTbM con sus valores
  const getSubTableFields = () => {
    return Object.values(formValues).filter(fd => 
      fd.field.dataType === 'SubTb' || fd.field.dataType === 'SubTbM'
    );
  };

  const loadFormData = async () => {
    try {
      setLoading(true);
      
      // Cargar campos del formulario
      console.log(`=== CARGANDO CAMPOS PARA FORM ID: ${formID} (tipo: ${typeof formID}) ===`);
      
      // Verificar que formID sea un número válido
      const numericFormID = typeof formID === 'string' ? parseInt(formID) : formID;
      console.log(`FormID convertido a número: ${numericFormID}`);
      
      const fieldsResult = await dbService.getFormFields(numericFormID);
      console.log('Resultado de getFormFields:', {
        success: fieldsResult.success,
        dataLength: fieldsResult.data ? (fieldsResult.data as FormField[]).length : 0,
        error: fieldsResult.error,
        data: fieldsResult.data
      });
      
      if (fieldsResult.success && fieldsResult.data && (fieldsResult.data as FormField[]).length > 0) {
        // Ordenar por el campo orden
        const fields = fieldsResult.data as FormField[];
        const sortedFields = fields.sort((a, b) => a.orden - b.orden);
        
        console.log(`✅ Cargados ${sortedFields.length} campos para formulario ${numericFormID}`);
        console.log('Campos encontrados:', sortedFields.map(f => ({ 
          id: f.formFieldID, 
          desc: f.description, 
          type: f.dataType,
          order: f.orden,
          required: f.requiered
        })));
        
        setFormFields(sortedFields);
        console.log('Estado formFields actualizado:', sortedFields.length);
      } else {
        console.error(`❌ Error cargando campos para formID ${numericFormID}:`, fieldsResult.error);
        console.log('fieldsResult.success:', fieldsResult.success);
        console.log('fieldsResult.data:', fieldsResult.data);
        console.log('length:', fieldsResult.data ? (fieldsResult.data as FormField[]).length : 'N/A');
        
        // Verificar si existen campos en la BD para este formID específico
        console.log('=== VERIFICACIÓN MANUAL ===');
        const manualQuery = await dbService.executeCustomQuery(
          'SELECT * FROM form_fields WHERE formID = ? ORDER BY orden ASC', 
          [numericFormID]
        );
        console.log('Query manual result:', manualQuery);
        
        // Verificar si existen campos en la BD para otros formIDs
        const allFieldsResult = await dbService.getAllFormFields();
        if (allFieldsResult.success && allFieldsResult.data) {
          const allFields = allFieldsResult.data as FormField[];
          console.log('=== TODOS LOS CAMPOS EN BD ===');
          const fieldsByForm = allFields.reduce((acc, field) => {
            acc[field.formID] = (acc[field.formID] || 0) + 1;
            return acc;
          }, {} as Record<number, number>);
          console.log('Campos por formID:', fieldsByForm);
          console.log('Total de campos:', allFields.length);
          
          // Buscar campos específicos para este formID
          const fieldsForThisForm = allFields.filter(f => f.formID === numericFormID);
          console.log(`Campos encontrados para formID ${numericFormID} en getAllFormFields:`, fieldsForThisForm.length);
          if (fieldsForThisForm.length > 0) {
            console.log('Estos campos sí existen:', fieldsForThisForm.map(f => ({ 
              id: f.formFieldID, 
              desc: f.description, 
              orden: f.orden 
            })));
            
            // Si existen en getAllFormFields pero no en getFormFields, hay un problema con getFormFields
            console.log('🚨 PROBLEMA: Los campos existen en getAllFormFields pero no en getFormFields');
            setFormFields(fieldsForThisForm.sort((a, b) => a.orden - b.orden));
            return; // No mostrar error, usar estos campos
          }
        }
        
        Alert.alert('Error', `No se encontraron campos para el formulario ${numericFormID}. Verifique que los datos estén sincronizados.`);
        navigation.goBack();
        return;
      }

      // Cargar personas (para campos de tipo PERSON)
      const personsResult = await dbService.getPersons();
      if (personsResult.success && personsResult.data) {
        setPersons(personsResult.data as Person[]);
        console.log(`Cargadas ${personsResult.data.length} personas`);
      } else {
        console.warn('Error cargando personas:', personsResult.error);
        setPersons([]);
      }

      // Cargar valores guardados en el almacenamiento solo si no se acaba de guardar
      if (!justSaved) {
        const savedValues = await StorageService.getFormValues(numericFormID);
        if (savedValues) {
          console.log('FormScreen: Cargando valores guardados:', Object.keys(savedValues));
          setFormValues(savedValues);
        } else {
          console.log('FormScreen: No hay valores guardados para este formulario');
        }
      } else {
        console.log('FormScreen: No cargando valores guardados porque se acaba de guardar el formulario');
        setJustSaved(false); // Resetear la bandera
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
      `FormScreen: handleFieldChange - ${fieldID}:`,
      formatFieldValueForLog(field.dataType, value),
    );
    
    setFormValues(prev => {
      const newValues = {
        ...prev,
        [fieldID]: { field, value }
      };
      
      // Obtener campos dependientes que deben ocultarse
      const dependentFields = getDependentFields(fieldID, formFields);
      console.log(`FormScreen: Campos dependientes de ${fieldID}:`, dependentFields);
      
      // Limpiar valores de campos dependientes que ahora están ocultos
      const cleanedValues = { ...newValues };
      dependentFields.forEach(depFieldId => {
        const depField = formFields.find(f => f.formFieldID === depFieldId);
        if (depField) {
          const shouldShow = shouldShowField(depField, newValues);
          if (!shouldShow) {
            console.log(`FormScreen: Limpiando campo dependiente ${depFieldId} porque está oculto`);
            delete cleanedValues[depFieldId];
          }
        }
      });
      
      console.log('FormScreen: Nuevos formValues:', Object.keys(cleanedValues));
      
      // Guardar automáticamente en el almacenamiento
      const numericFormID = typeof formID === 'string' ? parseInt(formID) : formID;
      StorageService.saveFormValues(numericFormID, cleanedValues).then(success => {
        if (success) {
          console.log('FormScreen: Valores guardados en almacenamiento');
        } else {
          console.error('FormScreen: Error guardando valores en almacenamiento');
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
        console.log(`FormScreen: Saltando validación para campo oculto ${field.formFieldID}`);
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

  const handleSave = async () => {
    if (!validateForm()) {
      Alert.alert('Formulario incompleto', 'Por favor complete todos los campos requeridos');
      return;
    }

    // Mostrar loading
    setLoading(true);

    try {
      // Crear objeto FormRes
      const formRes = {
        FormID: formID,
        IDProyecto: 1, // Siempre será 1 como solicitaste
        Descripcion: `Formulario ${formID} - ${new Date().toLocaleDateString()}`
      };

      // Crear array de FormResDetail (sin idFormRes por ahora)
      const detailsData: Array<{FormID: number, FormFieldID: string, Value: string}> = [];
      
      formFields.forEach(field => {
        // Solo guardar campos que están visibles
        const shouldShow = shouldShowField(field, formValues);
        if (!shouldShow) {
          console.log(`FormScreen: Saltando guardado para campo oculto ${field.formFieldID}`);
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

      // Crear objeto FormResponse
      const formResponse: FormResponse = {
        formRes,
        details: detailsData.map(detail => ({
          idFormRes: 0, // Se asignará después de insertar FormRes
          FormID: detail.FormID,
          FormFieldID: detail.FormFieldID,
          Value: detail.Value
        }))
      };

      console.log('=== GUARDANDO FORMULARIO ===');
      console.log('FormRes:', formRes);
      console.log('Details count:', detailsData.length);
      console.log('Details:', detailsData);

      // Guardar en la base de datos
      const result = await dbService.saveFormResponse(formResponse);
      
      if (result.success) {
        console.log('✅ Formulario guardado exitosamente');
        console.log('ID del formulario respondido:', result.data?.idFormRes);
        
        // Limpiar valores guardados en el almacenamiento
        const numericFormID = typeof formID === 'string' ? parseInt(formID) : formID;
        await Promise.all([
          StorageService.clearFormValues(numericFormID),
          StorageService.clearFormScrollPosition(numericFormID)
        ]);
        console.log('FormScreen: Valores temporales y posición del scroll limpiados del almacenamiento');
        
        // Limpiar los formValues para preparar un nuevo registro
        setFormValues({});
        console.log('FormScreen: formValues limpiados para nuevo registro');
        
        // Marcar que se acaba de guardar para evitar cargar valores guardados
        setJustSaved(true);
        console.log('FormScreen: Marcado como justSaved = true');
        
        Alert.alert(
          'Éxito', 
          `Formulario guardado correctamente\nID: ${result.data?.idFormRes}`, 
          [
            { 
              text: 'OK', 
              onPress: () => navigation.goBack() 
            }
          ]
        );
      } else {
        console.error('❌ Error guardando formulario:', result.error);
        Alert.alert(
          'Error', 
          `Error al guardar el formulario: ${result.error}`, 
          [
            { text: 'OK' }
          ]
        );
      }

    } catch (error) {
      console.error('Error en handleSave:', error);
      Alert.alert(
        'Error', 
        'Error inesperado al guardar el formulario', 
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
      '¿Está seguro que desea cancelar? Se perderán todos los datos ingresados.',
      [
        { text: 'No', style: 'cancel' },
        { 
          text: 'Sí, cancelar', 
          onPress: async () => {
            // Limpiar valores guardados en el almacenamiento
            const numericFormID = typeof formID === 'string' ? parseInt(formID) : formID;
            await Promise.all([
              StorageService.clearFormValues(numericFormID),
              StorageService.clearFormScrollPosition(numericFormID)
            ]);
            console.log('FormScreen: Valores temporales y posición del scroll limpiados al cancelar');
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
            formValues={formValues}
            allFormFields={formFields}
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

  // Debug del renderizado
  console.log('=== RENDER DEBUG FormScreen ===');
  console.log('formID:', formID, 'tipo:', typeof formID);
  console.log('loading:', loading);
  console.log('formFields.length:', formFields.length);
  console.log('formFields:', formFields.map(f => ({ id: f.formFieldID, desc: f.description })));
  console.log('================================');

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={CONFIG.COLORS.primary} />
        <Text style={styles.loadingText}>Cargando formulario...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
        <View style={styles.debugButtonsContainer}>
          <TouchableOpacity 
            style={styles.debugButton}
            onPress={debugDatabase}
          >
            <Text style={styles.debugButtonText}>🔍</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.debugButton}
            onPress={debugSubTables}
          >
            <Text style={styles.debugButtonText}>📊</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.headerTitle}>{title}</Text>
        <TouchableOpacity 
          style={styles.closeButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.closeButtonText}>✕</Text>
        </TouchableOpacity>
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
          <Text style={styles.formTitle}>Completar Formulario</Text>
          <Text style={styles.formSubtitle}>
            {formFields.length} campos • {formFields.filter(f => f.requiered).length} requeridos
          </Text>
          
          {/* Debug visual */}
          {formFields.length === 0 && (
            <View style={{ padding: 20, backgroundColor: '#ffeeee', borderRadius: 8, marginBottom: 20 }}>
              <Text style={{ color: '#cc0000', fontWeight: 'bold' }}>
                ⚠️ DEBUG: No hay campos para mostrar
              </Text>
              <Text style={{ color: '#666', fontSize: 12, marginTop: 5 }}>
                FormID: {formID} | Loading: {loading.toString()} | Length: {formFields.length}
              </Text>
            </View>
          )}
          
          {formFields.map(field => renderField(field))}
        </View>
      </ScrollView>

      {/* Botones de acción */}
      <View style={styles.actionContainer}>
        <TouchableOpacity 
          style={styles.saveButton} 
          onPress={handleSave}
        >
          <Text style={styles.saveButtonText}>Guardar</Text>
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
    justifyContent: 'space-between',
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
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  debugButtonsContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  debugButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
  },
  debugButtonText: {
    fontSize: 16,
  },
  closeButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
  },
  closeButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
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

export default FormScreen; 