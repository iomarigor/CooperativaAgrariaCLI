import { TableColumn, TableRecord, FormFieldTable } from './types';
import { FormFieldTable as FormFieldTableType } from '../../../../types';
import { isValidPolyValue } from '../poly/polyFormat';

export const isPolyDataType = (dataType: string | undefined | null): boolean =>
  dataType === 'Poly' || dataType === 'POLY';

/** Evita volcar en consola objetos/tablas/poly enormes (Metro: TOO BIG formatValueCalls). */
export const formatFieldValueForLog = (dataType: string, value: unknown): string => {
  if (value === undefined) return 'undefined';
  if (value === null) return 'null';
  if (dataType === 'Table' && typeof value === 'object' && value !== null) {
    const rec = (value as { records?: unknown[] }).records;
    const cols = (value as { columns?: unknown[] }).columns;
    return `Table(${Array.isArray(rec) ? rec.length : '?'} reg., ${
      Array.isArray(cols) ? cols.length : '?'
    } col.)`;
  }
  if (isPolyDataType(dataType) && typeof value === 'string') {
    return `Poly(${value.length} caracteres)`;
  }
  if (typeof value === 'string' && value.length > 160) {
    return `"${value.slice(0, 80)}…" (${value.length} caracteres)`;
  }
  if (typeof value === 'object') {
    try {
      const s = JSON.stringify(value);
      return s.length > 240 ? `${s.slice(0, 120)}… (${s.length} caracteres)` : s;
    } catch {
      return '[object]';
    }
  }
  return String(value);
};

export const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// Función para evaluar reglas condicionales
export const evaluateCondition = (when: string, formValues: {[key: string]: any}): boolean => {
  if (!when || when.trim() === '') {
    console.log('evaluateCondition: Sin condición, siempre mostrar');
    return true; // Sin condición, siempre mostrar
  }

  try {
    console.log(`evaluateCondition: Evaluando condición "${when}"`);
    console.log('evaluateCondition: formValues disponibles:', Object.keys(formValues));
    
    // Reemplazar referencias de campos con sus valores
    let condition = when;
    
    // Buscar patrones como {CampoID} y reemplazarlos con valores
    const fieldPattern = /\{([^}]+)\}/g;
    condition = condition.replace(fieldPattern, (match, fieldId) => {
      const value = formValues[fieldId];
      console.log(`evaluateCondition: Reemplazando {${fieldId}} con valor:`, value, 'tipo:', typeof value);
      
      if (value === undefined || value === null) {
        console.log(`evaluateCondition: Campo ${fieldId} no encontrado, usando 'null'`);
        return 'null';
      }
      // Si es booleano, convertir a número
      if (typeof value === 'boolean') {
        const result = value ? '1' : '0';
        console.log(`evaluateCondition: Booleano ${fieldId} convertido a:`, result);
        return result;
      }
      // Si es string, mantener como está
      const result = String(value);
      console.log(`evaluateCondition: Campo ${fieldId} convertido a string:`, result);
      return result;
    });

    console.log(`evaluateCondition: Condición final: "${condition}"`);
    
    // Evaluar la condición de forma más segura
    let result = false;
    
    // Manejar operadores comunes
    if (condition.includes('==')) {
      const [left, right] = condition.split('==').map(s => s.trim());
      result = left === right;
      console.log(`evaluateCondition: Comparación == ${left} === ${right} = ${result}`);
    } else if (condition.includes('!=')) {
      const [left, right] = condition.split('!=').map(s => s.trim());
      result = left !== right;
      console.log(`evaluateCondition: Comparación != ${left} !== ${right} = ${result}`);
    } else if (condition.includes('>')) {
      const [left, right] = condition.split('>').map(s => s.trim());
      result = parseFloat(left) > parseFloat(right);
      console.log(`evaluateCondition: Comparación > ${left} > ${right} = ${result}`);
    } else if (condition.includes('<')) {
      const [left, right] = condition.split('<').map(s => s.trim());
      result = parseFloat(left) < parseFloat(right);
      console.log(`evaluateCondition: Comparación < ${left} < ${right} = ${result}`);
    } else if (condition.includes('>=')) {
      const [left, right] = condition.split('>=').map(s => s.trim());
      result = parseFloat(left) >= parseFloat(right);
      console.log(`evaluateCondition: Comparación >= ${left} >= ${right} = ${result}`);
    } else if (condition.includes('<=')) {
      const [left, right] = condition.split('<=').map(s => s.trim());
      result = parseFloat(left) <= parseFloat(right);
      console.log(`evaluateCondition: Comparación <= ${left} <= ${right} = ${result}`);
    } else {
      // Si no hay operador, evaluar como expresión booleana
      result = Boolean(condition);
      console.log(`evaluateCondition: Evaluación booleana de "${condition}" = ${result}`);
    }
    
    console.log(`evaluateCondition: Resultado final: ${result}`);
    
    return result;
  } catch (error) {
    console.error('evaluateCondition: Error evaluando condición:', when, error);
    return false; // En caso de error, no mostrar
  }
};

// Función para verificar si un campo debe mostrarse
export const shouldShowField = (field: any, formValues: {[key: string]: any}): boolean => {
  console.log(`shouldShowField: Evaluando campo ${field.formFieldID} con condición: "${field.when}"`);
  
  if (!field.when || field.when.trim() === '') {
    console.log(`shouldShowField: Campo ${field.formFieldID} sin condición, siempre mostrar`);
    return true;
  }
  
  // Extraer valores simples de la estructura formValues
  const simpleValues: {[key: string]: any} = {};
  Object.entries(formValues).forEach(([fieldID, data]) => {
    if (data && typeof data === 'object' && 'value' in data) {
      // Estructura: {field: FormField, value: any}
      simpleValues[fieldID] = data.value;
    } else {
      // Estructura simple: {[key: string]: any}
      simpleValues[fieldID] = data;
    }
  });
  
  console.log(`shouldShowField: Valores extraídos para evaluación:`, simpleValues);
  
  const result = evaluateCondition(field.when, simpleValues);
  console.log(`shouldShowField: Campo ${field.formFieldID} - resultado: ${result}`);
  
  return result;
};

// Función para obtener campos dependientes de un campo específico
export const getDependentFields = (fieldID: string, allFields: any[]): string[] => {
  const dependentFields: string[] = [];
  
  allFields.forEach(field => {
    if (field.when && field.when.includes(`{${fieldID}}`)) {
      dependentFields.push(field.formFieldID);
    }
  });
  
  console.log(`getDependentFields: Campos dependientes de ${fieldID}:`, dependentFields);
  return dependentFields;
};

export const formatDate = (date: Date): string => {
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
};

export const formatDateToYYYYMMDD = (date: Date): string => {
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${year}-${month}-${day}`;
};

export const formatDateForDisplay = (date: Date): string => {
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};

export const formatDateTime = (date: Date): string => {
  const dateStr = formatDate(date);
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${dateStr} ${hours}:${minutes}`;
};

export const formatDateTimeToYYYYMMDDHHMMSS = (date: Date): string => {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const seconds = date.getSeconds().toString().padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
};

export const parseColumns = (dataDef: any): FormFieldTableType[] => {
  if (!dataDef || !Array.isArray(dataDef)) {
    return [];
  }
  
  return dataDef.map((col: any) => ({
    fieldRef: col.fieldRef || '',
    description: col.description || '',
    dataType: col.dataType || 'Text',
    dataDef: col.dataDef || null,
    requiered: col.requiered || false,
    when: col.when || null,
    valid: col.valid || null,
    orden: col.orden || 0,
    value: col.value || null,
  })).sort((a, b) => a.orden - b.orden);
};

export const createEmptyRecord = (columns: FormFieldTableType[]): TableRecord => {
  const record: TableRecord = {
    id: generateId(),
  };
  
  columns.forEach(column => {
    if (column.dataType === 'Bool') {
      record[column.fieldRef] = false;
    } else if (column.dataType === 'Num') {
      record[column.fieldRef] = 0;
    } else if (column.dataType === 'Script') {
      record[column.fieldRef] = '';
    } else {
      record[column.fieldRef] = '';
    }
  });
  
  return record;
};

export const validateRecord = (record: TableRecord, columns: FormFieldTableType[]): string[] => {
  const errors: string[] = [];
  
  columns.forEach(column => {
    if (!column.requiered) {
      return;
    }

    const value = record[column.fieldRef];

    if (isPolyDataType(column.dataType)) {
      if (!isValidPolyValue(value)) {
        errors.push(
          `${column.description}: registre un polígono cerrado con al menos 3 puntos`,
        );
      }
      return;
    }

    if (value === undefined || value === null || value === '') {
      errors.push(`${column.description} es requerido`);
    }

    if (column.dataType === 'Bool' && typeof value !== 'boolean') {
      errors.push(`Debe seleccionar una opción para ${column.description}`);
    }
  });
  
  return errors;
}; 