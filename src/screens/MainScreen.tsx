import React, { useState, useEffect, useRef } from 'react';
import { Alert, Image, StyleSheet, Text, TouchableOpacity, View, Animated, Dimensions, Modal, ActivityIndicator, SafeAreaView, StatusBar, Platform } from 'react-native';
import { images } from '../assets/images';
import { CONFIG } from '../config';
import { StorageService } from '../storage/StorageService';
import { dbService } from '../services/DatabaseService';
import { ApiService } from '../services/ApiService';
import { useGlobalToast } from '../context/ToastContext';
import { HomeContent } from '../components/content';
import { MainScreenProps, FormModule } from '../types';
import { appState } from '../utils/AppState';
import MapTestComponent from '../components/MapTestComponent';

const { width: screenWidth } = Dimensions.get('window');

const MainScreen: React.FC<MainScreenProps> = ({ navigation, route }) => {
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [userName, setUserName] = useState('Usuario Cooperativa');
  const [showSessionToast, setShowSessionToast] = useState(true);
  const [modules, setModules] = useState<FormModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOnlineMode, setIsOnlineMode] = useState(true);
  const [syncStatus, setSyncStatus] = useState<string>('');
  const [hasPerformedAutoRefresh, setHasPerformedAutoRefresh] = useState(false);
  const sidebarAnimation = useState(new Animated.Value(-screenWidth * 0.8))[0];
  
  const { showInfo, showError, showSuccess } = useGlobalToast();
  const statusBarHeight = Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 0;

  // Usar useEffect con estrategia de persistencia global para evitar re-inicialización
  useEffect(() => {
    console.log('MainScreen montado, isInitialized:', appState.isMainScreenInitialized);
    
    // Solo inicializar una vez para evitar re-inicialización al regresar de otras pantallas
    if (!appState.isMainScreenInitialized) {
      console.log('Primera vez - inicializando...');
      initializeScreen();
      appState.isMainScreenInitialized = true;
    } else {
      console.log('Ya inicializado - cargando datos guardados y no ejecutando initializeScreen');
      // Restaurar datos previamente cargados si están disponibles
      if (appState.mainScreenData) {
        const savedData = appState.mainScreenData;
        console.log('Restaurando datos guardados:', Object.keys(savedData));
        setModules(savedData.modules || []);
        setUserName(savedData.userName || 'Usuario Cooperativa');
        setIsOnlineMode(savedData.isOnlineMode ?? true);
        setSyncStatus(savedData.syncStatus || '');
      }
      setLoading(false);
    }
  }, []); // Array de dependencias vacío - solo se ejecuta una vez por mount

  // Guardar datos cuando cambien para restaurarlos al regresar
  useEffect(() => {
    if (appState.isMainScreenInitialized && !loading) {
      appState.mainScreenData = {
        modules,
        userName,
        isOnlineMode,
        syncStatus
      };
    }
  }, [modules, userName, isOnlineMode, syncStatus, loading]);

  // Toast de sesión separado
  useEffect(() => {
    // Mostrar toast de sesión iniciada por 3 segundos
    if (showSessionToast) {
      const timer = setTimeout(() => {
        setShowSessionToast(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [showSessionToast]);

  // Efecto para verificar si necesita hacer refresh automático (primera vez desde login)
  useEffect(() => {
    const checkAutoRefresh = async () => {
      // Obtener el parámetro de navegación
      const isFirstLogin = route.params?.isFirstLogin;
      
      // Solo ejecutar si no está cargando, es la primera vez desde login, 
      // está en modo online y no se ha ejecutado ya el refresh automático
      if (!loading && isFirstLogin && isOnlineMode && !hasPerformedAutoRefresh) {
        console.log('Primera vez desde login - haciendo refresh automático');
        setHasPerformedAutoRefresh(true); // Marcar como ejecutado ANTES de hacer refresh
        await handleRefresh();
      }
    };

    // Solo ejecutar si realmente es la primera vez desde login
    // Evitar ejecutar cuando regresamos de otras pantallas
    if (route.params?.isFirstLogin && !hasPerformedAutoRefresh) {
      // Pequeño delay para asegurar que la inicialización esté completa
      const timer = setTimeout(checkAutoRefresh, 500);
      return () => clearTimeout(timer);
    }
  }, [loading, isOnlineMode, hasPerformedAutoRefresh]); // Removemos route.params de las dependencias

  const initializeScreen = async () => {
    try {
      console.log('Inicializando pantalla...');
      await loadUserData();
      await initializeDatabase();
      await loadModulesFromDatabase(); // Solo cargar datos locales al inicializar
    } catch (error) {
      console.error('Error initializing screen:', error);
      showError('Error al inicializar la pantalla');
    } finally {
      setLoading(false);
    }
  };

  const loadUserData = async () => {
    try {
      const session = await StorageService.getUserSession();
      if (session?.user?.fullName) {
        setUserName(session.user.fullName);
        const onlineMode = session.isOnline ?? true;
        setIsOnlineMode(onlineMode);
        
        // Determinar estado de conexión
        if (onlineMode) {
          setSyncStatus('🌐 Conectado');
        } else {
          setSyncStatus('📱 Desconectado');
        }
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const initializeDatabase = async () => {
    try {
      console.log('Inicializando base de datos...');
      const result = await dbService.initDatabase();
      if (!result.success) {
        console.error('Error inicializando BD:', result.error);
        showError('Error al inicializar base de datos local');
      } else {
        console.log('Base de datos inicializada correctamente');
      }
    } catch (error) {
      console.error('Error en initializeDatabase:', error);
    }
  };

  const loadModules = async () => {
    try {
      // Obtener el modo directamente de la sesión para evitar problemas de timing
      const session = await StorageService.getUserSession();
      const actualOnlineMode = session?.isOnline ?? true;
      
      if (actualOnlineMode) {
        // MODO CONECTADO: Cargar desde API y guardar en BD local
        console.log('Cargando módulos en modo CONECTADO');
        await loadModulesFromAPI();
      } else {
        // MODO DESCONECTADO: Cargar desde BD local
        console.log('Cargando módulos en modo DESCONECTADO');
        await loadModulesFromDatabase();
      }
    } catch (error) {
      console.error('Error loading modules:', error);
      // Si falla el modo conectado, intentar cargar desde BD local
      const session = await StorageService.getUserSession();
      const actualOnlineMode = session?.isOnline ?? true;
      if (actualOnlineMode) {
        console.log('Fallback: Intentando cargar desde BD local...');
        await loadModulesFromDatabase();
      }
    }
  };

  const loadModulesFromAPI = async () => {
    try {
      console.log('Obteniendo formularios desde el servidor...');
      const response = await ApiService.getForms();
      
      if (response.success && response.data?.estado && response.data.datos) {
        const formsData = response.data.datos;
        console.log(`API devolvió ${formsData.length} formularios`);
        
        // Guardar en base de datos local
        const saveResult = await dbService.saveFormModules(formsData);
        if (saveResult.success) {
          console.log('Formularios guardados en BD local');
          // Sincronización silenciosa - no mostrar mensaje al usuario
        } else {
          console.error('Error guardando en BD:', saveResult.error);
        }
        
        // Actualizar estado local
        console.log('Actualizando estado con', formsData.length, 'módulos');
        setModules(formsData);
        setSyncStatus('🌐 Sincronizado');
        console.log('Estado actualizado, modules.length debería ser:', formsData.length);
        
        // Después de cargar los módulos, cargar los campos de cada formulario
        await loadFormFieldsFromAPI(formsData);
        
        // Cargar personas
        await loadPersonsFromAPI();
        
        // Cargar subtablas
        await loadSubTablesFromAPI();
        
      } else {
        throw new Error(response.error || 'No se recibieron datos válidos del servidor');
      }
    } catch (error: any) {
      console.error('Error cargando desde API:', error);
      setSyncStatus('⚠️ Error de conexión');
      // Fallback silencioso a datos locales - no mostrar error al usuario
      
      // Fallback a datos locales
      await loadModulesFromDatabase();
    }
  };

  const loadFormFieldsFromAPI = async (forms: FormModule[]) => {
    try {
      console.log(`Cargando campos para ${forms.length} formularios...`);
      setSyncStatus('🔄 Cargando campos...');
      
      let totalFieldsLoaded = 0;
      
      for (const form of forms) {
        try {
          console.log(`Obteniendo campos para formulario ${form.formID}: ${form.description}`);
          const fieldsResponse = await ApiService.getFormFields(form.formID);
          
          if (fieldsResponse.success && fieldsResponse.data?.estado && fieldsResponse.data.datos) {
            const formFields = fieldsResponse.data.datos;
            console.log(`Formulario ${form.formID} tiene ${formFields.length} campos`);
            
            // Guardar campos en BD local
            const saveFieldsResult = await dbService.saveFormFields(form.formID, formFields);
            if (saveFieldsResult.success) {
              totalFieldsLoaded += formFields.length;
              console.log(`Campos guardados para formulario ${form.formID}`);
            } else {
              console.error(`Error guardando campos para formulario ${form.formID}:`, saveFieldsResult.error);
            }
          } else {
            console.warn(`No se pudieron obtener campos para formulario ${form.formID}:`, fieldsResponse.error);
          }
        } catch (fieldError: any) {
          console.error(`Error obteniendo campos para formulario ${form.formID}:`, fieldError);
          // Continuar con el siguiente formulario
        }
      }
      
      console.log(`Proceso completado: ${totalFieldsLoaded} campos cargados en total`);
      setSyncStatus('✅ Completo');
      
    } catch (error: any) {
      console.error('Error cargando campos de formularios:', error);
      setSyncStatus('⚠️ Error en campos');
    }
  };

  const loadPersonsFromAPI = async () => {
    try {
      console.log('Cargando personas desde el servidor...');
      setSyncStatus('🔄 Cargando personas...');
      
      const response = await ApiService.getPersons();
      
      if (response.success && response.data?.estado && response.data.datos) {
        const personsData = response.data.datos;
        console.log(`API devolvió ${personsData.length} personas`);
        
        // Guardar en base de datos local
        const saveResult = await dbService.savePersons(personsData);
        if (saveResult.success) {
          console.log('Personas guardadas en BD local');
        } else {
          console.error('Error guardando personas en BD:', saveResult.error);
        }
        
        console.log(`Proceso completado: ${personsData.length} personas cargadas`);
        setSyncStatus('✅ Completo');
        
      } else {
        console.warn('No se pudieron obtener personas:', response.error);
        setSyncStatus('⚠️ Error personas');
      }
    } catch (error: any) {
      console.error('Error cargando personas:', error);
      setSyncStatus('⚠️ Error personas');
    }
  };

  const loadSubTablesFromAPI = async () => {
    try {
      console.log('Cargando subtablas desde el servidor...');
      setSyncStatus('🔄 Cargando subtablas...');
      
      const response = await ApiService.getSubTables();
      
      if (response.success && response.data?.estado && response.data.datos) {
        const subTablesData = response.data.datos;
        console.log(`API devolvió ${subTablesData.length} subtablas`);
        console.log('Datos de subtablas recibidos:', JSON.stringify(subTablesData, null, 2));
        
        // Calcular total de valores
        const totalValues = subTablesData.reduce((total, table) => 
          total + table.subTableValue.length, 0);
        console.log(`Total de valores en subtablas: ${totalValues}`);
        
        // Guardar en base de datos local
        console.log('🔄 Guardando subtablas en BD local...');
        const saveResult = await dbService.saveSubTables(subTablesData);
        
        if (saveResult.success) {
          console.log('✅ Subtablas guardadas correctamente en BD local');
          console.log(`📊 Estadísticas: ${subTablesData.length} tablas, ${saveResult.data?.values || 0} valores totales`);
          
          // Verificar que se guardaron correctamente
          console.log('🔍 Verificando datos guardados...');
          const verifyResult = await dbService.getSubTables();
          
          if (verifyResult.success && verifyResult.data) {
            const savedTables = verifyResult.data as any[];
            console.log(`✅ Verificación exitosa: ${savedTables.length} subtablas recuperadas de BD`);
            
            // Mostrar detalles de cada subtabla guardada
            savedTables.forEach((table, index) => {
              console.log(`  ${index + 1}. ${table.subTableID}: ${table.subTableValue.length} valores`);
            });
          } else {
            console.error('❌ Error verificando datos guardados:', verifyResult.error);
          }
        } else {
          console.error('❌ Error guardando subtablas en BD:', saveResult.error);
        }
        
        console.log(`Proceso completado: ${subTablesData.length} subtablas con ${totalValues} valores cargados`);
        setSyncStatus('✅ Completo');
        
      } else {
        console.warn('No se pudieron obtener subtablas:', response.error);
        setSyncStatus('⚠️ Error subtablas');
      }
    } catch (error: any) {
      console.error('Error cargando subtablas:', error);
      setSyncStatus('⚠️ Error subtablas');
    }
  };

  const loadModulesFromDatabase = async () => {
    try {
      console.log('Cargando formularios desde BD local...');
      const result = await dbService.getFormModules();
      
      if (result.success && result.data) {
        const localForms = result.data as FormModule[];
        console.log(`BD local devolvió ${localForms.length} formularios`);
        
        if (localForms.length > 0) {
          console.log('Actualizando estado con', localForms.length, 'módulos locales');
          setModules(localForms);
          setSyncStatus(isOnlineMode ? '📱 Datos locales' : '📱 Desconectado');
          console.log('Estado actualizado, modules.length debería ser:', localForms.length);
          // Carga silenciosa de datos locales
        } else {
          // No hay datos locales
          console.log('No hay datos locales, estableciendo array vacío');
          setModules([]);
          setSyncStatus('📭 Sin datos');
          // No mostrar error - el usuario verá el estado vacío en la interfaz
        }
      } else {
        throw new Error(result.error || 'Error accediendo a la base de datos local');
      }
    } catch (error: any) {
      console.error('Error cargando desde BD:', error);
      setModules([]);
      setSyncStatus('❌ Error local');
      // Error silencioso - mostrar estado vacío en interfaz
    }
  };

  const toggleSidebar = () => {
    const targetValue = sidebarVisible ? -screenWidth * 0.8 : 0;
    
    Animated.timing(sidebarAnimation, {
      toValue: targetValue,
      duration: 250,
      useNativeDriver: true,
    }).start();
    
    setSidebarVisible(!sidebarVisible);
  };

  // Función para sincronización completa de datos
  const syncAllData = async () => {
    try {
      console.log('=== SINCRONIZACIÓN COMPLETA DESDE MAINSCREEN ===');
      
      // Limpiar datos de configuración existentes
      console.log('0. Limpiando datos de configuración...');
      try {
        const clearResult = await dbService.clearConfigurationData();
        if (clearResult.success) {
          console.log('✅ Datos de configuración eliminados');
        } else {
          console.error('❌ Error limpiando datos:', clearResult.error);
        }
      } catch (error) {
        console.error('❌ Error en limpieza:', error);
      }
      
      let syncResults = {
        modules: false,
        fields: false,
        persons: false,
        subtables: false
      };
      
      // 1. Sincronizar módulos/formularios
      console.log('1. Sincronizando módulos...');
      try {
        const formsResponse = await ApiService.getForms();
        if (formsResponse.success && formsResponse.data?.estado && formsResponse.data.datos) {
          const formsData = formsResponse.data.datos;
          console.log(`✅ Módulos obtenidos: ${formsData.length}`);
          
          const saveModulesResult = await dbService.saveFormModules(formsData);
          if (saveModulesResult.success) {
            console.log('✅ Módulos guardados en BD local');
            syncResults.modules = true;
            
            // Actualizar estado local
            setModules(formsData);
            setSyncStatus('🌐 Sincronizado');
          } else {
            console.error('❌ Error guardando módulos:', saveModulesResult.error);
          }
          
          // 2. Sincronizar campos de formularios
          console.log('2. Sincronizando campos de formularios...');
          let totalFieldsLoaded = 0;
          let formsWithFields = 0;
          for (const form of formsData) {
            try {
              const fieldsResponse = await ApiService.getFormFields(form.formID);
              if (fieldsResponse.success && fieldsResponse.data?.estado && fieldsResponse.data.datos) {
                const formFields = fieldsResponse.data.datos;
                console.log(`   Formulario ${form.formID}: ${formFields.length} campos`);
                
                const saveFieldsResult = await dbService.saveFormFields(form.formID, formFields);
                if (saveFieldsResult.success) {
                  totalFieldsLoaded += formFields.length;
                  formsWithFields++;
                } else {
                  console.error(`   ❌ Error guardando campos para formulario ${form.formID}`);
                }
              }
            } catch (fieldError) {
              console.error(`   ❌ Error obteniendo campos para formulario ${form.formID}:`, fieldError);
            }
          }
          console.log(`✅ Campos sincronizados: ${totalFieldsLoaded} total en ${formsWithFields} formularios`);
          syncResults.fields = formsWithFields > 0;
          
        } else {
          console.error('❌ Error obteniendo módulos:', formsResponse.error);
        }
      } catch (error) {
        console.error('❌ Error en sincronización de módulos:', error);
      }
      
      // 3. Sincronizar personas
      console.log('3. Sincronizando personas...');
      try {
        const personsResponse = await ApiService.getPersons();
        if (personsResponse.success && personsResponse.data?.estado && personsResponse.data.datos) {
          const personsData = personsResponse.data.datos;
          console.log(`✅ Personas obtenidas: ${personsData.length}`);
          
          const savePersonsResult = await dbService.savePersons(personsData);
          if (savePersonsResult.success) {
            console.log('✅ Personas guardadas en BD local');
            syncResults.persons = true;
          } else {
            console.error('❌ Error guardando personas:', savePersonsResult.error);
          }
        }
      } catch (error) {
        console.error('❌ Error en sincronización de personas:', error);
      }
      
      // 4. Sincronizar subtablas
      console.log('4. Sincronizando subtablas...');
      try {
        const subTablesResponse = await ApiService.getSubTables();
        if (subTablesResponse.success && subTablesResponse.data?.estado && subTablesResponse.data.datos) {
          const subTablesData = subTablesResponse.data.datos;
          console.log(`✅ Subtablas obtenidas: ${subTablesData.length}`);
          
          const saveSubTablesResult = await dbService.saveSubTables(subTablesData);
          if (saveSubTablesResult.success) {
            console.log('✅ Subtablas guardadas en BD local');
            syncResults.subtables = true;
          } else {
            console.error('❌ Error guardando subtablas:', saveSubTablesResult.error);
          }
        }
      } catch (error) {
        console.error('❌ Error en sincronización de subtablas:', error);
      }
      
      // Resumen de sincronización
      const successfulSyncs = Object.values(syncResults).filter(Boolean).length;
      const totalSyncs = Object.keys(syncResults).length;
      
      console.log('=== RESUMEN DE SINCRONIZACIÓN ===');
      console.log(`Módulos: ${syncResults.modules ? '✅' : '❌'}`);
      console.log(`Campos: ${syncResults.fields ? '✅' : '❌'}`);
      console.log(`Personas: ${syncResults.persons ? '✅' : '❌'}`);
      console.log(`Subtablas: ${syncResults.subtables ? '✅' : '❌'}`);
      console.log(`Total: ${successfulSyncs}/${totalSyncs} sincronizaciones exitosas`);
      console.log('===================================');
      
      return successfulSyncs > 0;
    } catch (error) {
      console.error('❌ Error general en sincronización:', error);
      return false;
    }
  };

  const handleRefresh = async () => {
    // Verificar modo actual directamente de la sesión
    const session = await StorageService.getUserSession();
    const actualOnlineMode = session?.isOnline ?? true;
    
    if (!actualOnlineMode) {
      // En modo offline, no hay nada que actualizar - no mostrar mensaje
      return;
    }

    setLoading(true);
    try {
      setSyncStatus('🔄 Sincronizando...');
      const syncSuccess = await syncAllData();
      if (syncSuccess) {
        console.log('✅ Sincronización completada exitosamente');
      } else {
        console.log('⚠️ Sincronización completada con errores');
        setSyncStatus('⚠️ Error de sincronización');
      }
    } catch (error) {
      console.error('Error en refresh:', error);
      setSyncStatus('❌ Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      'Cerrar Sesión',
      '¿Estás seguro que deseas cerrar sesión?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar Sesión',
          style: 'destructive',
          onPress: async () => {
            await StorageService.removeUserSession();
            // Resetear estado global para que se inicialice correctamente en el próximo login
            appState.resetAll();
            navigation.replace('Login');
          },
        },
      ]
    );
  };

  const handleModulePress = (module: FormModule) => {
    navigation.navigate('ModuleDetail', {
      moduleId: module.formID.toString(),
      title: module.description,
    });
  };

  // Agregar temporalmente para probar el mapa
  const showMapTest = __DEV__; // Solo en desarrollo

  // Debug: Ver qué se está renderizando
  console.log('=== RENDER DEBUG ===');
  console.log('modules.length:', modules.length);
  console.log('loading:', loading);
  console.log('isOnlineMode:', isOnlineMode);
  console.log('syncStatus:', syncStatus);
  console.log('====================');

  /* if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={CONFIG.COLORS.primary} />
        <Text style={styles.loadingText}>Cargando módulos...</Text>
        <Text style={styles.loadingSubtext}>Inicializando base de datos</Text>
      </View>
    );
  } */

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
        <TouchableOpacity onPress={toggleSidebar} style={styles.headerButton}>
          <Text style={styles.hamburgerIcon}>☰</Text>
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>COOPERATIVA AGRARIA</Text>
        
        <TouchableOpacity onPress={handleRefresh} style={styles.headerButton}>
          <Text style={styles.refreshIcon}>🔄</Text>
        </TouchableOpacity>
      </View>

      {/* Contenido Principal */}
      <View style={styles.content}>
        <HomeContent
          userName={userName}
          modules={modules}
          isOnlineMode={isOnlineMode}
          onModulePress={handleModulePress}
        />
      </View>

      {/* Agregar temporalmente para probar el mapa */}
      {/* {showMapTest && (
        <View style={{ height: 300, margin: 20 }}>
          <MapTestComponent />
        </View>
      )} */}

      {/* Toast de Sesión Iniciada */}
      {showSessionToast && (
        <View style={styles.sessionToast}>
          <Text style={styles.sessionToastIcon}>✅</Text>
          <Text style={styles.sessionToastText}>Sesión iniciada correctamente</Text>
        </View>
      )}

      {/* Overlay del Sidebar */}
      {sidebarVisible && (
        <TouchableOpacity
          style={[
            styles.overlay,
            { paddingTop: statusBarHeight } // Usar statusBarHeight dinámicamente
          ]}
          activeOpacity={1}
          onPress={toggleSidebar}
        />
      )}

      {/* Sidebar */}
      <Animated.View
        style={[
          styles.sidebar,
          {
            transform: [{ translateX: sidebarAnimation }],
            paddingTop: statusBarHeight, // Usar statusBarHeight dinámicamente
          },
        ]}
      >
        {/* Header del Sidebar */}
        <View style={styles.sidebarHeader}>
          <Image source={images.icon} style={styles.sidebarLogo} resizeMode="contain" />
          <Text style={styles.sidebarTitle}>COOPERATIVA AGRARIA</Text>
          <Text style={styles.sidebarUsername}>{userName}</Text>
          <View style={styles.statusContainer}>
            <View style={[
              styles.statusDot, 
              { backgroundColor: isOnlineMode ? '#4CAF50' : '#FF9800' }
            ]} />
            <Text style={styles.statusText}>
              {isOnlineMode ? 'CONECTADO' : 'DESCONECTADO'}
            </Text>
          </View>
        </View>

        {/* Menú del Sidebar */}
        <View style={styles.sidebarMenu}>
          <TouchableOpacity 
            style={styles.sidebarMenuItem}
            onPress={() => {
              setSidebarVisible(false);
              // Ya estamos en inicio
            }}
          >
            <Text style={styles.sidebarMenuIcon}>🏠</Text>
            <Text style={styles.sidebarMenuText}>Inicio</Text>
          </TouchableOpacity>

        </View>

        {/* Botón de Cerrar Sesión */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutIcon}>🚪</Text>
          <Text style={styles.logoutText}>Cerrar Sesión</Text>
        </TouchableOpacity>
      </Animated.View>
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
  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 20,
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  loadingSubtext: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
  },
  // Header
  header: {
    backgroundColor: CONFIG.COLORS.primary,
    paddingTop: 25,
    paddingBottom: 10,
    paddingHorizontal: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  headerButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hamburgerIcon: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  refreshIcon: {
    color: '#FFFFFF',
    fontSize: 18,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  // Contenido Principal
  content: {
    flex: 1,
    padding: 20,
  },

  // Toast de Sesión
  sessionToast: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    right: 20,
    backgroundColor: '#4CAF50',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 12,
    elevation: 5,
  },
  sessionToastIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  sessionToastText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  // Sidebar
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 998,
  },
  sidebar: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: screenWidth * 0.8,
    height: '100%',
    backgroundColor: CONFIG.COLORS.primary,
    zIndex: 999,
    elevation: 10,
  },
  sidebarHeader: {
    paddingTop: 20,
    paddingBottom: 30,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.2)',
  },
  sidebarLogo: {
    width: 80,
    height: 80,
    marginBottom: 15,
  },
  sidebarTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 5,
  },
  sidebarUsername: {
    color: '#FFFFFF',
    fontSize: 14,
    marginBottom: 10,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4CAF50',
    marginRight: 8,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  sidebarMenu: {
    flex: 1,
    paddingTop: 20,
  },
  sidebarMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginHorizontal: 10,
    marginBottom: 5,
    borderRadius: 10,
  },
  sidebarMenuIcon: {
    fontSize: 18,
    marginRight: 15,
  },
  sidebarMenuText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
  },
  // Información de sincronización en sidebar
  syncInfoContainer: {
    marginTop: 20,
    marginHorizontal: 10,
    padding: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
  },
  syncInfoTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  syncInfoText: {
    color: '#FFFFFF',
    fontSize: 12,
    marginBottom: 3,
  },
  syncInfoDetails: {
    color: '#FFFFFF',
    fontSize: 11,
    opacity: 0.8,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    marginHorizontal: 10,
    marginBottom: 30,
    backgroundColor: 'rgba(244, 67, 54, 0.2)',
    borderRadius: 10,
  },
  logoutIcon: {
    fontSize: 18,
    marginRight: 15,
  },
  logoutText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
  },
});

export default MainScreen; 