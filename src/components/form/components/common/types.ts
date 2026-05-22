import { FormField, Person, FormValue, FormFieldTable } from '../../../../types';

export interface BaseInputProps {
  field: FormField;
  value: any;
  onChange: (value: any) => void;
  error?: string;
  formData?: { [key: string]: any };
}

export interface SubTableInputProps extends BaseInputProps {
  formValues: {[key: string]: {field: FormField, value: any}};
  allFormFields?: FormField[]; // Lista completa de campos del formulario para filtrado
  showIn?: 'form' | 'table'; // Contexto de tabla cuando se renderiza dentro de una tabla
  allFormFieldsTable?: FormFieldTable[]; // Lista completa de campos del formulario para filtrado
  formDataTable?: {[key: string]: any}; // Datos del formulario de la tabla
  columnsTable?: FormFieldTable[]; // Columnas de la tabla
}
export interface ScriptInputProps extends BaseInputProps{
  formValues: {[k: string]: {field: FormField, value: any}};
  formDataTable?: {[k: string]: any}; // Datos del formulario de la tabla
  columnsTable?: FormFieldTable[]; // Columnas de la tabla
}
export interface PersonInputProps extends BaseInputProps {
  persons: Person[];
}

export interface TableColumn {
  fieldRef: string;
  description: string;
  dataType: string;
  dataDef: string | null;
  requiered: boolean;
  when: string | null;
  valid: string | null;
  orden: number;
}

export interface TableRecord {
  id: string;
  [key: string]: any;
}

export interface TableInputProps extends BaseInputProps {
  persons?: Person[];
  formValues?: {[key: string]: {field: FormField, value: any}};
  allFormFields?: FormField[];
}

export interface TableValue {
  records: TableRecord[];
  columns: FormFieldTable[];
}

// Re-export FormFieldTable para uso en otros archivos
export type { FormFieldTable }; 