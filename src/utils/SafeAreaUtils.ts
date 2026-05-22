import { Platform, StatusBar, Dimensions } from 'react-native';
import { useEffect, useState } from 'react';

// Detectar si el dispositivo tiene barra de navegación del sistema
export const hasSystemNavigationBar = (): boolean => {
  if (Platform.OS !== 'android') {
    return false;
  }

  const { width, height } = Dimensions.get('window');
  
  // Detectar si hay barra de navegación basándose en la relación de aspecto
  // Los dispositivos con navegación por gestos suelen tener una relación de aspecto diferente
  const aspectRatio = width / height;
  
  // Si la relación de aspecto es mayor a 2.1, probablemente tiene navegación por gestos
  // Si es menor, probablemente tiene botones de navegación
  // También considerar la densidad de píxeles para una detección más precisa
  const pixelDensity = width * height;
  
  // Dispositivos con navegación por gestos suelen tener mayor densidad de píxeles
  return aspectRatio < 2.1 && pixelDensity < 2000000; // Aproximadamente 2MP
};

// Obtener la altura de la barra de navegación del sistema
export const getSystemNavigationBarHeight = (): number => {
  if (Platform.OS !== 'android') {
    return 0;
  }

  if (hasSystemNavigationBar()) {
    // Altura típica de la barra de navegación del sistema en Android
    return 48;
  }

  return 0;
};

// Obtener padding dinámico para el header
export const getHeaderPadding = (): { top: number; bottom: number } => {
  const statusBarHeight = StatusBar.currentHeight || 0;
  
  return {
    top: statusBarHeight + 10, // 10px adicional para el header
    bottom: 10
  };
};

// Obtener padding dinámico para el contenido
export const getContentPadding = (): { top: number; bottom: number } => {
  const statusBarHeight = StatusBar.currentHeight || 0;
  const navigationBarHeight = getSystemNavigationBarHeight();
  
  return {
    top: statusBarHeight,
    bottom: navigationBarHeight
  };
};

// Detectar si el contenido se superpone con elementos del sistema
export const isContentOverlappingSystemUI = (): boolean => {
  if (Platform.OS !== 'android') {
    return false;
  }

  return hasSystemNavigationBar();
};

// Hook para detectar dinámicamente las áreas seguras
export const useSafeAreaInsets = () => {
  const [safeAreaInsets, setSafeAreaInsets] = useState({
    top: 0,
    bottom: 0,
    left: 0,
    right: 0
  });

  useEffect(() => {
    const updateSafeAreaInsets = () => {
      const statusBarHeight = StatusBar.currentHeight || 0;
      const navigationBarHeight = getSystemNavigationBarHeight();
      
      setSafeAreaInsets({
        top: statusBarHeight,
        bottom: navigationBarHeight,
        left: 0,
        right: 0
      });
    };

    updateSafeAreaInsets();
    
    // Escuchar cambios en las dimensiones de la pantalla
    const subscription = Dimensions.addEventListener('change', updateSafeAreaInsets);
    
    return () => {
      subscription?.remove();
    };
  }, []);

  return safeAreaInsets;
};

// Hook para obtener padding dinámico para headers
export const useHeaderPadding = () => {
  const safeAreaInsets = useSafeAreaInsets();
  
  return {
    top: safeAreaInsets.top + 10, // 10px adicional para el header
    bottom: 10
  };
};

// Hook para obtener padding dinámico para contenido
export const useContentPadding = () => {
  const safeAreaInsets = useSafeAreaInsets();
  
  return {
    top: safeAreaInsets.top,
    bottom: safeAreaInsets.bottom
  };
}; 

// Detectar automáticamente si hay superposición con elementos del sistema
export const detectSystemUIOverlap = (): {
  hasTopOverlap: boolean;
  hasBottomOverlap: boolean;
  topPadding: number;
  bottomPadding: number;
} => {
  if (Platform.OS !== 'android') {
    return {
      hasTopOverlap: false,
      hasBottomOverlap: false,
      topPadding: 0,
      bottomPadding: 0
    };
  }

  const statusBarHeight = StatusBar.currentHeight || 0;
  const hasNavigationBar = hasSystemNavigationBar();
  const navigationBarHeight = hasNavigationBar ? 48 : 0;

  return {
    hasTopOverlap: statusBarHeight > 0,
    hasBottomOverlap: hasNavigationBar,
    topPadding: statusBarHeight,
    bottomPadding: navigationBarHeight
  };
};

// Función para obtener padding dinámico basado en la detección automática
export const getDynamicPadding = () => {
  const overlap = detectSystemUIOverlap();
  
  return {
    header: {
      top: overlap.hasTopOverlap ? overlap.topPadding + 10 : 10,
      bottom: 10
    },
    content: {
      top: overlap.hasTopOverlap ? overlap.topPadding : 0,
      bottom: overlap.hasBottomOverlap ? overlap.bottomPadding : 0
    },
    action: {
      bottom: overlap.hasBottomOverlap ? overlap.bottomPadding + 20 : 20
    }
  };
}; 