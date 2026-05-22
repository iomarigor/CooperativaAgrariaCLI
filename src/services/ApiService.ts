import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { CONFIG } from '../config';
import { StorageService } from '../storage/StorageService';
import { ApiResponse, LoginCredentials, LoginResponse, User, ServerLoginResponse, ServerLoginData, AppSettings, FormsResponse, FormModule, FormFieldsResponse, GetFormFieldsRequest, PersonsResponse, SubTablesResponse } from '../types';

export class ApiService {
  private static instance: AxiosInstance = ApiService.createInstance();

  private static createInstance(): AxiosInstance {
    const instance = axios.create({
      baseURL: CONFIG.API.BASE_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor para agregar token
    instance.interceptors.request.use(
      async (config) => {
        const session = await StorageService.getUserSession();
        if (session?.token) {
          config.headers.Authorization = `Bearer ${session.token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor para manejar errores globales
    instance.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401) {
          // Token expirado, eliminar sesión
          await StorageService.removeUserSession();
        }
        return Promise.reject(error);
      }
    );

    return instance;
  }

  // Actualizar la URL base desde configuraciones
  private static async updateInstanceBaseURL(): Promise<void> {
    try {
      const settings = await StorageService.getAppSettings();
      if (settings.serverUrl && settings.serverUrl !== this.instance.defaults.baseURL) {
        this.instance.defaults.baseURL = settings.serverUrl;
        console.log('Base URL actualizada a:', settings.serverUrl);
      }
    } catch (error) {
      console.error('Error updating base URL:', error);
    }
  }

  // Método genérico para hacer requests
  private static async makeRequest<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    endpoint: string,
    data?: any
  ): Promise<ApiResponse<T>> {
    try {
      // Actualizar URL base antes de hacer la request
      await this.updateInstanceBaseURL();
      
      let response: AxiosResponse;
      
      switch (method) {
        case 'GET':
          response = await this.instance.get(endpoint);
          break;
        case 'POST':
          response = await this.instance.post(endpoint, data);
          break;
        case 'PUT':
          response = await this.instance.put(endpoint, data);
          break;
        case 'DELETE':
          response = await this.instance.delete(endpoint);
          break;
      }

      return {
        success: true,
        data: response.data,
      };
    } catch (error: any) {
      console.error(`API Error (${method} ${endpoint}):`, error);
      
      // Log detallado de la respuesta del servidor si existe
      if (error.response?.data) {
        console.log('Respuesta del servidor (error):', JSON.stringify(error.response.data, null, 2));
      }
      
      return {
        success: false,
        error: error.response?.data?.message || error.response?.data?.mensaje || error.message || 'Error de conexión',
      };
    }
  }

  // Método de login usando la API real
  static async login(credentials: LoginCredentials): Promise<LoginResponse> {
    try {
      // Actualizar URL base antes del login
      await this.updateInstanceBaseURL();

      // Formato requerido por el servidor
      const loginData = {
        UserName: credentials.username,
        Password: credentials.password,
      };

      const response = await this.instance.post<ServerLoginResponse>('/api/User/login', loginData);

      // Procesar respuesta del servidor
      if (response.data.estado && response.data.datos) {
        const serverData = response.data.datos;
        
        // Convertir datos del servidor al formato de la app
        const user: User = {
          id: serverData.userId.toString(),
          username: serverData.userName,
          fullName: serverData.userName,
          role: 'user',
        };

        return {
          success: true,
          user,
          token: serverData.token,
          message: response.data.mensaje,
          serverData,
        };
      } else {
        return {
          success: false,
          message: response.data.mensaje || 'Error en las credenciales',
        };
      }
    } catch (error: any) {
      console.error('Login error:', error);
      
      // Análisis detallado del error
      if (error.code === 'ECONNREFUSED') {
        return {
          success: false,
          message: 'Conexión rechazada. El servidor no está disponible o la URL es incorrecta.',
        };
      } else if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
        return {
          success: false,
          message: 'Timeout de conexión. El servidor tarda mucho en responder.',
        };
      } else if (error.code === 'ENOTFOUND') {
        return {
          success: false,
          message: 'No se puede resolver la URL. Verifique la dirección del servidor.',
        };
      } else if (error.response?.status === 400 || error.response?.status === 401) {
        return {
          success: false,
          message: error.response.data?.mensaje || 'Credenciales incorrectas',
        };
      } else if (error.response?.status >= 500) {
        return {
          success: false,
          message: 'Error del servidor. Intente más tarde.',
        };
      } else if (error.message?.includes('Network Error')) {
        return {
          success: false,
          message: 'Error de red. Verifique su conexión a internet y los permisos de la app.',
        };
      }
      
      return {
        success: false,
        message: `Error de conexión: ${error.message || 'Error desconocido'}`,
      };
    }
  }

  // Método de login offline usando credenciales guardadas
  static async loginOffline(credentials: LoginCredentials): Promise<LoginResponse> {
    try {
      console.log('Iniciando login offline para usuario:', credentials.username);
      
      // Validar credenciales contra las guardadas localmente
      const isValid = await StorageService.validateOfflineCredentials(
        credentials.username, 
        credentials.password
      );

      if (isValid) {
        // Crear usuario básico para modo offline
        const user: User = {
          id: 'offline_user',
          username: credentials.username,
          fullName: credentials.username,
          role: 'user',
        };

        // Crear token offline básico
        const offlineToken = `offline_${credentials.username}_${Date.now()}`;

        console.log('Login offline exitoso');
        return {
          success: true,
          user,
          token: offlineToken,
          message: 'Sesión iniciada en modo offline',
        };
      } else {
        return {
          success: false,
          message: 'Credenciales incorrectas o no hay credenciales guardadas para modo offline',
        };
      }
    } catch (error: any) {
      console.error('Error en login offline:', error);
      return {
        success: false,
        message: 'Error durante el login offline',
      };
    }
  }

  // Obtener formularios/módulos desde el servidor
  static async getForms(): Promise<ApiResponse<FormsResponse>> {
    try {
      console.log('Obteniendo formularios desde el servidor...');
      const response = await this.makeRequest<FormsResponse>('GET', '/api/form');
      
      if (response.success && response.data) {
        console.log(`Formularios obtenidos: ${response.data.datos?.length || 0} registros`);
      }
      
      return response;
    } catch (error: any) {
      console.error('Error obteniendo formularios:', error);
      return {
        success: false,
        error: `Error al obtener formularios: ${error.message || 'Error desconocido'}`,
      };
    }
  }

  // Obtener campos de un formulario específico
  static async getFormFields(formID: number): Promise<ApiResponse<FormFieldsResponse>> {
    try {
      console.log(`Obteniendo campos del formulario ${formID}...`);
      const requestBody: GetFormFieldsRequest = { FormID: formID };
      const response = await this.makeRequest<FormFieldsResponse>('POST', '/api/form/obtenercampos', requestBody);
      
      if (response.success && response.data) {
        console.log(`Campos obtenidos para formulario ${formID}: ${response.data.datos?.length || 0} campos`);
      }
      
      return response;
    } catch (error: any) {
      console.error(`Error obteniendo campos del formulario ${formID}:`, error);
      return {
        success: false,
        error: `Error al obtener campos del formulario: ${error.message || 'Error desconocido'}`,
      };
    }
  }

  // Obtener personas desde el servidor
  static async getPersons(): Promise<ApiResponse<PersonsResponse>> {
    try {
      console.log('Obteniendo personas desde el servidor...');
      const response = await this.makeRequest<PersonsResponse>('GET', '/api/person/obtener');
      
      if (response.success && response.data) {
        console.log(`Personas obtenidas: ${response.data.datos?.length || 0} registros`);
      }
      
      return response;
    } catch (error: any) {
      console.error('Error obteniendo personas:', error);
      return {
        success: false,
        error: `Error al obtener personas: ${error.message || 'Error desconocido'}`,
      };
    }
  }

  // Obtener subtablas desde el servidor
  static async getSubTables(): Promise<ApiResponse<SubTablesResponse>> {
    try {
      console.log('Obteniendo subtablas desde el servidor...');
      const response = await this.makeRequest<SubTablesResponse>('POST', '/api/form/subtableobtener');
      
      if (response.success && response.data) {
        console.log(`Subtablas obtenidas: ${response.data.datos?.length || 0} tablas`);
        if (response.data.datos) {
          const totalValues = response.data.datos.reduce((total, table) => 
            total + table.subTableValue.length, 0);
          console.log(`Total de valores en subtablas: ${totalValues}`);
        }
      }
      
      return response;
    } catch (error: any) {
      console.error('Error obteniendo subtablas:', error);
      return {
        success: false,
        error: `Error al obtener subtablas: ${error.message || 'Error desconocido'}`,
      };
    }
  }

  // Obtener perfil de usuario
  /* static async getUserProfile(): Promise<ApiResponse<User>> {
    return await this.makeRequest<User>('GET', '/api/User/profile');
  } */

  // Obtener módulos disponibles
  static async getModules(): Promise<ApiResponse<any[]>> {
    return await this.makeRequest<any[]>('GET', '/api/modules');
  }

  // Métodos específicos para cada módulo
  static async getAgronomicData(): Promise<ApiResponse<any>> {
    return await this.makeRequest<any>('GET', '/api/agronomic');
  }

  static async getCreditData(): Promise<ApiResponse<any>> {
    return await this.makeRequest<any>('GET', '/api/credits');
  }

  static async getPartnersData(): Promise<ApiResponse<any>> {
    return await this.makeRequest<any>('GET', '/api/partners');
  }

  static async getWorkshopsData(): Promise<ApiResponse<any>> {
    return await this.makeRequest<any>('GET', '/api/workshops');
  }

  static async getAssistanceData(): Promise<ApiResponse<any>> {
    return await this.makeRequest<any>('GET', '/api/assistance');
  }

  // Método para exportar datos de formularios al servidor
  static async exportFormData(formData: any[]): Promise<ApiResponse<any>> {
    try {
      console.log('=== EXPORTANDO DATOS DE FORMULARIO ===');
      console.log('JSON que se enviará al servidor:');
      console.log(JSON.stringify(formData, null, 2));
      
      const response = await this.makeRequest<any>('POST', '/api/form/guardarform', formData);
      
      if (response.success) {
        console.log('✅ Datos exportados exitosamente');
        console.log('Respuesta del servidor:', response.data);
      } else {
        console.error('❌ Error exportando datos:', response.error);
        console.log('Respuesta del servidor:', response.data);
      }
      
      return response;
    } catch (error: any) {
      console.error('Error en exportación de datos:', error);
      return {
        success: false,
        error: `Error al exportar datos: ${error.message || 'Error desconocido'}`,
      };
    }
  }

  // Método para actualizar la URL base de la API manualmente
  static updateBaseURL(newBaseURL: string): void {
    this.instance.defaults.baseURL = newBaseURL;
    console.log('Base URL actualizada manualmente a:', newBaseURL);
  }

  // Método para probar conexión con el servidor
  static async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      await this.updateInstanceBaseURL();
      
      console.log('=== TEST DE CONEXIÓN ===');
      console.log('URL Base actual:', this.instance.defaults.baseURL);
      
      // Test simple con timeout reducido
      const response = await this.instance.get('/api/health', { 
        timeout: 3000,
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        }
      });
      
      console.log('Test exitoso:', response.status);
      return {
        success: true,
        message: 'Conexión exitosa al servidor',
      };
    } catch (error: any) {
      console.log('=== ERROR EN TEST DE CONEXIÓN ===');
      console.error('Error completo:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      console.error('Response status:', error.response?.status);
      
      // Si /api/health no existe, intentar con un endpoint más básico
      if (error.response?.status === 404) {
        try {
          console.log('Health endpoint no encontrado, probando endpoint básico...');
          const basicTest = await this.instance.get('/', { timeout: 3000 });
          return {
            success: true,
            message: 'Servidor accesible (sin endpoint /api/health)',
          };
        } catch (basicError: any) {
          console.error('Error en test básico:', basicError);
        }
      }
      
      // Análisis específico del error
      if (error.code === 'ECONNREFUSED') {
        return {
          success: false,
          message: 'Conexión rechazada - El servidor no está disponible',
        };
      } else if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
        return {
          success: false,
          message: 'Timeout - El servidor no responde a tiempo',
        };
      } else if (error.code === 'ENOTFOUND') {
        return {
          success: false,
          message: 'URL no encontrada - Verifique la dirección',
        };
      } else if (error.message?.includes('Network Error')) {
        return {
          success: false,
          message: 'Error de red - Verifique permisos e internet',
        };
      } else if (error.response?.status >= 500) {
        return {
          success: true,
          message: 'Servidor accesible pero con error interno',
        };
      }
      
      return {
        success: false,
        message: `Error: ${error.message || 'Conexión fallida'}`,
      };
    }
  }
} 