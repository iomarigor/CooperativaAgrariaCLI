/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { CONFIG } from './src/config';
import { ToastProvider } from './src/context/ToastContext';
import AppNavigator from './src/navigation/AppNavigator';
import { FileService } from './src/services/FileService';

// Importar DatabaseDebugger en modo desarrollo
if (__DEV__) {
  import('./src/utils/DatabaseDebugger');
  console.log('🔍 DatabaseDebugger cargado. Funciones disponibles:');
  console.log('   - dbStats() - Mostrar estadísticas de BD');
  console.log('   - dbForms() - Mostrar todos los formularios');
  console.log('   - dbClear() - Limpiar todos los datos de BD');
  console.log('   - dbTest() - Insertar datos de prueba');
  console.log('   - dbQuick() - Log rápido de formularios');
  console.log('   - dbSession() - Inspeccionar sesión del usuario');
  console.log('   - dbStorage() - Inspeccionar configuraciones guardadas');
  console.log('   - dbClearStorage() - Limpiar configuraciones y sesión');
  console.log('   - dbDiag() - Diagnóstico completo');
  console.log('   - dbSubTables() - Probar sincronización de subtablas');
  console.log('   - dbSubTableComponents() - Probar componentes de subtabla');
  console.log('   - dbVerifySubTableStructure() - Verificar estructura de subtablas');
  console.log('   - dbDiagnoseSubTableIssue() - Diagnosticar problema de subtablas');
}

function App(): React.JSX.Element {
  useEffect(() => {
    // Inicializar servicios al cargar la aplicación
    const initializeServices = async () => {
      try {
        await FileService.initialize();
        console.log('✅ FileService inicializado');
      } catch (error) {
        console.error('❌ Error inicializando FileService:', error);
      }
    };

    initializeServices();
  }, []);

  return (
    <ToastProvider>
      <StatusBar
        barStyle="light-content"
        backgroundColor={CONFIG.COLORS.primary}
        translucent={false}
      />
      <AppNavigator />
    </ToastProvider>
  );
}

export default App;
