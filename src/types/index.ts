// User types
export interface User {
  id: string;
  username: string;
  email?: string;
  fullName?: string;
  role?: string;
  avatar?: string;
  // Campos adicionales del servidor
  serverUserId?: number;
  isActive?: boolean;
  dateExpired?: string;
}

export interface UserSession {
  user: User;
  token: string;
  refreshToken?: string;
  loginTime: number;
  expiresAt: number;
  isOnline: boolean;
  // Datos adicionales del servidor para referencia
  serverData?: ServerLoginData;
  // Modo offline
  offlineMode?: boolean;
}

// Login types - Actualizados para la API real
export interface LoginCredentials {
  username: string;
  password: string;
}

// Estructura de la respuesta real del servidor
export interface ServerLoginData {
  userId: number;
  userName: string;
  dateExpired: string;
  token: string;
  isActive: boolean;
}

export interface ServerLoginResponse {
  estado: boolean;
  datos: ServerLoginData;
  mensaje: string;
}

// Respuesta procesada para la app
export interface LoginResponse {
  success: boolean;
  user?: User;
  token?: string;
  message?: string;
  serverData?: ServerLoginData;
}

// Module types
export interface AppModule {
  id: string;
  title: string;
  description?: string;
  icon: string;
  color: string;
  route: string;
  isActive: boolean;
  badge?: number;
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// Storage types
export interface StorageData {
  [key: string]: any;
}

// Configuraciones de la app
export interface AppSettings {
  serverUrl: string;
  fontSize: number;
  rememberUser: boolean;
  connectedMode: boolean;
}

// Form/Module types - Nuevos tipos para formularios
export interface FormModule {
  formID: number;
  description: string;
  projectID: number;
  periodID: number;
  project: string;
  period: string;
  comments: string;
}

export interface FormsResponse {
  estado: boolean;
  datos: FormModule[];
  mensaje: string;
}

// Form Field types - Tipos para los campos de formularios
export interface FormField {
  id?: number; // ID único auto incrementable
  formID: number;
  formDescription: string;
  formFieldID: string;
  description: string;
  dataType: string;
  dataDef: string | any[] | any; // Puede ser string, array de objetos, o un objeto
  requiered: boolean;
  when: string;
  valid: string;
  orden: number;
}

export interface FormFieldTable {
  id?: number; // ID único auto incrementable
  fieldRef: string;
  description: string;
  dataType: string;
  dataDef: string | any[] | any; // Puede ser string, array de objetos, o un objeto
  requiered: boolean;
  when: string|null;
  valid: string|null;
  orden: number;
  value: string|null;
}

export interface FormFieldsResponse {
  estado: boolean;
  datos: FormField[];
  mensaje?: string;
}

// Request type para obtener campos de formulario
export interface GetFormFieldsRequest {
  FormID: number;
}

// Person types - Tipos para las personas
export interface Person {
  id?: number; // ID único auto incrementable
  personID: number;
  firstName: string;
  lastName: string;
  fullName: string;
}

export interface PersonsResponse {
  estado: boolean;
  datos: Person[];
  mensaje?: string;
}

// Database types
export interface DatabaseResult {
  success: boolean;
  data?: any;
  error?: string;
}

// Toast types
export type ToastType = 'success' | 'error' | 'warning' | 'info';

// Navigation types - Simplificado para no depender de React Navigation
export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  Main: undefined;
  ModuleDetail: { moduleId: string; title: string };
  FormScreen: { formID: number; title: string };
  FormResponsesScreen: { formID: number; title: string };
  EditFormResponseScreen: { formID: number; idFormRes: number; title: string };
  TableManagement: { 
    fieldId: string; 
    fieldName: string; 
    tableData: any; 
    persons: Person[]; 
    onUpdate: (updatedData: any) => void;
  };
  GpsMap: {
    initialValue?: string;
    onLocationSelected: (location: string) => void;
  };
  PolyMap: {
    initialValue?: string;
    onPolygonSaved: (value: string) => void;
  };
};

// Navegación simplificada
export interface SimpleNavigation {
  currentRoute: keyof RootStackParamList;
  params?: any;
  navigate: (route: keyof RootStackParamList, params?: any) => void;
  replace: (route: keyof RootStackParamList, params?: any) => void;
  goBack: () => void;
}

export interface SimpleRoute {
  params?: any;
}

// Props de pantalla simplificadas
export interface SplashScreenProps {
  navigation: SimpleNavigation;
  route: SimpleRoute;
}

export interface LoginScreenProps {
  navigation: SimpleNavigation;
  route: SimpleRoute;
}

export interface MainScreenProps {
  navigation: SimpleNavigation;
  route: SimpleRoute;
}

export interface ModuleDetailScreenProps {
  navigation: SimpleNavigation;
  route: SimpleRoute;
}

export interface FormScreenProps {
  navigation: SimpleNavigation;
  route: SimpleRoute;
}

export interface FormResponsesScreenProps {
  navigation: SimpleNavigation;
  route: SimpleRoute;
}

export interface EditFormResponseScreenProps {
  navigation: SimpleNavigation;
  route: SimpleRoute;
}

// Form input types
export interface FormValue {
  [fieldID: string]: any;
}

export interface ValidationError {
  fieldID: string;
  message: string;
}

// Component props
export interface ThemeProps {
  theme: {
    colors: {
      primary: string;
      titleText: string;
      secondaryText: string;
      primaryBackground: string;
      secondaryBackground: string;
      primaryIcon: string;
      secondaryIcon: string;
    };
  };
} 

// SubTable types - Tipos para las subtablas
export interface SubTableValue {
  recordID: number;
  description: string;
  parentID: number | null;
}

export interface SubTable {
  subTableID: string;
  description: string;
  parent: string;
  subTableValue: SubTableValue[];
}

export interface SubTablesResponse {
  estado: boolean;
  datos: SubTable[];
  mensaje: string;
}

// Form Response types - Tipos para formularios respondidos
export interface FormRes {
  idFormRes?: number;
  FormID: number;
  IDProyecto: number;
  Descripcion?: string;
  FechaCreacion?: string;
}

export interface FormResDetail {
  id?: number;
  idFormRes: number;
  FormID: number;
  FormFieldID: string;
  Value?: string;
  FechaCreacion?: string;
}

export interface FormResponse {
  formRes: FormRes;
  details: FormResDetail[];
} 