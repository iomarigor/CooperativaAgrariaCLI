// Exportar tipos y utilidades comunes
export * from './common';

// Exportar componentes de formulario
export { TextInput_ } from './text';
export { NumberInput } from './number';
export { CommentInput } from './comment';
export { BooleanInput } from './boolean';
export { DateInput } from './date';
export { PersonInput } from './person';
export { TableInput, setTableNavigation } from './table';
export { GpsInput, setGpsNavigation } from './gps';
export { PolyInput, setPolyNavigation, isValidPolyValue } from './poly';
export { ScriptInput, runFormScript, wrapScriptHtmlFragment } from './script';
export { SubTbInput } from './subtb';
export { SubTbMInput } from './subtbm';
export { PhotoInput } from './photo'; 