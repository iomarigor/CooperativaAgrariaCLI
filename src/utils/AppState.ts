import { useEffect, useState } from 'react';
import { Platform, StatusBar, AppState } from 'react-native';

// Singleton para mantener estado global de la aplicación
class AppStateManager {
  private static instance: AppStateManager;
  private _isMainScreenInitialized: boolean = false;
  private _mainScreenData: any = null;

  private constructor() {}

  public static getInstance(): AppStateManager {
    if (!AppStateManager.instance) {
      AppStateManager.instance = new AppStateManager();
    }
    return AppStateManager.instance;
  }

  // Getters y setters para el estado de inicialización del MainScreen
  get isMainScreenInitialized(): boolean {
    return this._isMainScreenInitialized;
  }

  set isMainScreenInitialized(value: boolean) {
    this._isMainScreenInitialized = value;
    console.log('🌐 AppState: MainScreen initialized =', value);
  }

  get mainScreenData(): any {
    return this._mainScreenData;
  }

  set mainScreenData(data: any) {
    this._mainScreenData = data;
    console.log('🌐 AppState: MainScreen data saved');
  }

  // Método para resetear todo (útil para logout)
  public resetAll(): void {
    this._isMainScreenInitialized = false;
    this._mainScreenData = null;
    console.log('🌐 AppState: All state reset');
  }
}

export const appState = AppStateManager.getInstance();

// Hook personalizado para manejar áreas seguras dinámicamente
export const useSafeAreaPadding = () => {
  const [bottomPadding, setBottomPadding] = useState(0);
  const [topPadding, setTopPadding] = useState(0);

  useEffect(() => {
    const updatePadding = () => {
      if (Platform.OS === 'android') {
        // En Android, detectar si hay barra de navegación del sistema
        // StatusBar.currentHeight nos da la altura de la barra de estado
        const statusBarHeight = StatusBar.currentHeight || 0;
        
        // Para la parte superior, usar la altura de la barra de estado
        setTopPadding(statusBarHeight);
        
        // Para la parte inferior, detectar si hay barra de navegación
        // Por ahora, usar un valor conservador que se puede ajustar
        // En dispositivos con navegación por gestos, esto será 0
        // En dispositivos con botones de navegación, esto será la altura de la barra
        const navigationBarHeight = 0; // Se puede detectar dinámicamente si es necesario
        setBottomPadding(navigationBarHeight);
      } else {
        // En iOS, SafeAreaView maneja esto automáticamente
        setTopPadding(0);
        setBottomPadding(0);
      }
    };

    updatePadding();
    
    // Escuchar cambios en el estado de la aplicación
    const subscription = AppState.addEventListener('change', updatePadding);
    
    return () => {
      subscription?.remove();
    };
  }, []);

  return { topPadding, bottomPadding };
};

// Función para obtener el padding dinámico basado en el tipo de dispositivo
export const getDynamicPadding = () => {
  if (Platform.OS === 'android') {
    const statusBarHeight = StatusBar.currentHeight || 0;
    return {
      top: statusBarHeight,
      bottom: 0, // Se puede ajustar según sea necesario
    };
  }
  return { top: 0, bottom: 0 };
}; 