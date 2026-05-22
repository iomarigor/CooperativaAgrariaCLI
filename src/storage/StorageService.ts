import AsyncStorage from '@react-native-async-storage/async-storage';
import { CONFIG } from '../config';
import { StorageData, UserSession, AppSettings } from '../types';

// Usar AsyncStorage real para persistencia
const storage = AsyncStorage;

export class StorageService {
  
  // Cifrado básico para contraseñas (Base64 + salt simple)
  private static encodePassword(password: string, username: string): string {
    try {
      // Usar el username como salt básico
      const combined = `${password}:${username}:cooperativa_salt`;
      return btoa(combined); // Base64 encode
    } catch (error) {
      console.error('Error encoding password:', error);
      return '';
    }
  }

  private static decodePassword(encodedPassword: string, username: string): string {
    try {
      const decoded = atob(encodedPassword); // Base64 decode
      const parts = decoded.split(':');
      if (parts.length >= 3 && parts[1] === username && parts[2] === 'cooperativa_salt') {
        return parts[0]; // Retornar la contraseña original
      }
      return '';
    } catch (error) {
      console.error('Error decoding password:', error);
      return '';
    }
  }

  // Método genérico para guardar datos
  static async setItem(key: string, value: any): Promise<boolean> {
    try {
      const jsonValue = JSON.stringify(value);
      await storage.setItem(key, jsonValue);
      return true;
    } catch (error) {
      console.error('Error saving data:', error);
      return false;
    }
  }

  // Método genérico para obtener datos
  static async getItem<T>(key: string): Promise<T | null> {
    try {
      const jsonValue = await storage.getItem(key);
      return jsonValue != null ? JSON.parse(jsonValue) : null;
    } catch (error) {
      console.error('Error getting data:', error);
      return null;
    }
  }

  // Método para eliminar datos
  static async removeItem(key: string): Promise<boolean> {
    try {
      await storage.removeItem(key);
      return true;
    } catch (error) {
      console.error('Error removing data:', error);
      return false;
    }
  }

  // Método para limpiar todo el storage
  static async clear(): Promise<boolean> {
    try {
      await storage.clear();
      return true;
    } catch (error) {
      console.error('Error clearing storage:', error);
      return false;
    }
  }

  // Métodos específicos para la sesión del usuario
  static async saveUserSession(session: UserSession): Promise<boolean> {
    return await this.setItem(CONFIG.STORAGE_KEYS.USER_SESSION, session);
  }

  static async getUserSession(): Promise<UserSession | null> {
    return await this.getItem<UserSession>(CONFIG.STORAGE_KEYS.USER_SESSION);
  }

  static async removeUserSession(): Promise<boolean> {
    return await this.removeItem(CONFIG.STORAGE_KEYS.USER_SESSION);
  }

  // Método para verificar si la sesión es válida
  static async isSessionValid(): Promise<boolean> {
    try {
      const session = await this.getUserSession();
      if (!session) return false;
      
      const now = Date.now();
      return now < session.expiresAt;
    } catch (error) {
      console.error('Error checking session validity:', error);
      return false;
    }
  }

  // Métodos para configuraciones de la app
  static async saveAppSettings(settings: AppSettings): Promise<boolean> {
    return await this.setItem('APP_SETTINGS', settings);
  }

  static async getAppSettings(): Promise<AppSettings> {
    const defaultSettings: AppSettings = {
      serverUrl: 'http://apiform.sisquipu.com',
      fontSize: 16,
      rememberUser: true,
      connectedMode: true,
    };

    try {
      const settings = await this.getItem<AppSettings>('APP_SETTINGS');
      return settings || defaultSettings;
    } catch (error) {
      console.error('Error getting app settings:', error);
      return defaultSettings;
    }
  }

  // Métodos para recordar usuario (solo username, NO password por seguridad)
  static async saveRememberedUser(username: string): Promise<boolean> {
    return await this.setItem('REMEMBERED_USER', username);
  }

  static async getRememberedUser(): Promise<string | null> {
    return await this.getItem<string>('REMEMBERED_USER');
  }

  static async removeRememberedUser(): Promise<boolean> {
    return await this.removeItem('REMEMBERED_USER');
  }

  // Métodos para manejar contraseñas guardadas (para modo offline)
  static async saveRememberedPassword(username: string, password: string): Promise<boolean> {
    try {
      if (!username || !password) {
        console.warn('Username o password vacío, no se guardará');
        return false;
      }

      const encodedPassword = this.encodePassword(password, username);
      if (!encodedPassword) {
        console.error('Error al cifrar la contraseña');
        return false;
      }

      const credentials = {
        username,
        password: encodedPassword,
        savedAt: Date.now(),
      };

      return await this.setItem('REMEMBERED_CREDENTIALS', credentials);
    } catch (error) {
      console.error('Error saving remembered password:', error);
      return false;
    }
  }

  static async getRememberedPassword(username: string): Promise<string | null> {
    try {
      const credentials = await this.getItem<{
        username: string;
        password: string;
        savedAt: number;
      }>('REMEMBERED_CREDENTIALS');

      if (!credentials || credentials.username !== username) {
        return null;
      }

      // Verificar que las credenciales no sean muy antiguas (máximo 30 días)
      const maxAge = 30 * 24 * 60 * 60 * 1000; // 30 días en ms
      if (Date.now() - credentials.savedAt > maxAge) {
        console.log('Credenciales guardadas muy antiguas, eliminando...');
        await this.removeRememberedCredentials();
        return null;
      }

      return this.decodePassword(credentials.password, username);
    } catch (error) {
      console.error('Error getting remembered password:', error);
      return null;
    }
  }

  static async removeRememberedCredentials(): Promise<boolean> {
    return await this.removeItem('REMEMBERED_CREDENTIALS');
  }

  static async validateOfflineCredentials(username: string, password: string): Promise<boolean> {
    try {
      const savedPassword = await this.getRememberedPassword(username);
      if (!savedPassword) {
        console.log('No hay credenciales guardadas para validación offline');
        return false;
      }

      const isValid = savedPassword === password;
      console.log('Validación offline:', isValid ? 'exitosa' : 'fallida');
      return isValid;
    } catch (error) {
      console.error('Error validating offline credentials:', error);
      return false;
    }
  }

  // Métodos para preferencias del usuario
  static async saveUserPreferences(preferences: StorageData): Promise<boolean> {
    return await this.setItem(CONFIG.STORAGE_KEYS.USER_PREFERENCES, preferences);
  }

  static async getUserPreferences(): Promise<StorageData | null> {
    return await this.getItem<StorageData>(CONFIG.STORAGE_KEYS.USER_PREFERENCES);
  }

  // Métodos para datos offline
  static async saveOfflineData(data: StorageData): Promise<boolean> {
    return await this.setItem(CONFIG.STORAGE_KEYS.OFFLINE_DATA, data);
  }

  static async getOfflineData(): Promise<StorageData | null> {
    return await this.getItem<StorageData>(CONFIG.STORAGE_KEYS.OFFLINE_DATA);
  }

  // Métodos para manejar valores temporales del formulario
  static async saveFormValues(formID: number, formValues: {[key: string]: {field: any, value: any}}): Promise<boolean> {
    const key = `FORM_VALUES_${formID}`;
    return await this.setItem(key, formValues);
  }

  static async getFormValues(formID: number): Promise<{[key: string]: {field: any, value: any}} | null> {
    const key = `FORM_VALUES_${formID}`;
    return await this.getItem<{[key: string]: {field: any, value: any}}>(key);
  }

  static async clearFormValues(formID: number): Promise<boolean> {
    const key = `FORM_VALUES_${formID}`;
    return await this.removeItem(key);
  }

  // Métodos para manejar la posición del scroll del formulario
  static async saveFormScrollPosition(formID: number, scrollY: number): Promise<boolean> {
    const key = `FORM_SCROLL_${formID}`;
    return await this.setItem(key, scrollY);
  }

  static async getFormScrollPosition(formID: number): Promise<number | null> {
    const key = `FORM_SCROLL_${formID}`;
    return await this.getItem<number>(key);
  }

  static async clearFormScrollPosition(formID: number): Promise<boolean> {
    const key = `FORM_SCROLL_${formID}`;
    return await this.removeItem(key);
  }
} 