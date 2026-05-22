import React, { useState, useEffect } from 'react';
import { Alert, Image, StyleSheet, Text, TextInput, TouchableOpacity, View, Switch, Modal, ScrollView, ActivityIndicator, SafeAreaView } from 'react-native';
import { images } from '../assets/images';
import { CONFIG } from '../config';
import { ApiService } from '../services/ApiService';
import { StorageService } from '../storage/StorageService';
import { LoginScreenProps, AppSettings } from '../types';
import { dbService } from '../services/DatabaseService';

const LoginScreen: React.FC<LoginScreenProps> = ({ navigation }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [rememberUser, setRememberUser] = useState(true);
  const [connectedMode, setConnectedMode] = useState(true);
  
  // Estados para el modal de configuración
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [serverUrl, setServerUrl] = useState('http://apiform.sisquipu.com');
  const [fontSize, setFontSize] = useState(16);
  const [showFontSizeDropdown, setShowFontSizeDropdown] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionResult, setConnectionResult] = useState<{ success: boolean; message: string } | null>(null);

  // Cargar configuraciones al iniciar
  useEffect(() => {
    loadSettings();
    loadRememberedUser();
    
  }, []);

  const loadSettings = async () => {
    try {
      console.log('=== CARGANDO CONFIGURACIONES ===');
      const settings = await StorageService.getAppSettings();
      
      console.log('Configuraciones cargadas:', settings);
      
      setServerUrl(settings.serverUrl);
      setFontSize(settings.fontSize);
      setRememberUser(settings.rememberUser);
      setConnectedMode(settings.connectedMode);
      
      console.log('Estados actualizados:');
      console.log('- serverUrl:', settings.serverUrl);
      console.log('- fontSize:', settings.fontSize);
      console.log('- rememberUser:', settings.rememberUser);
      console.log('- connectedMode:', settings.connectedMode);
      console.log('=================================');
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const loadRememberedUser = async () => {
    try {
      console.log('=== CARGANDO USUARIO RECORDADO ===');
      const settings = await StorageService.getAppSettings();
      console.log('Configuración rememberUser:', settings.rememberUser);
      
      if (settings.rememberUser) {
        const rememberedUsername = await StorageService.getRememberedUser();
        console.log('Usuario recordado encontrado:', rememberedUsername);
        if (rememberedUsername) {
          setUsername(rememberedUsername);
          console.log('Usuario establecido en estado:', rememberedUsername);
        }
      } else {
        console.log('Recordar usuario desactivado');
      }
      console.log('==================================');
    } catch (error) {
      console.error('Error loading remembered user:', error);
    }
  };

  const saveSettings = async () => {
    try {
      console.log('=== GUARDANDO CONFIGURACIONES ===');
      const settings: AppSettings = {
        serverUrl,
        fontSize,
        rememberUser,
        connectedMode,
      };
      
      console.log('Configuraciones a guardar:', settings);
      
      const saveResult = await StorageService.saveAppSettings(settings);
      console.log('Resultado del guardado:', saveResult);
      
      // Si se desactivó recordar usuario, eliminar usuario y credenciales guardadas
      if (!rememberUser) {
        await StorageService.removeRememberedUser();
        await StorageService.removeRememberedCredentials();
        console.log('Configuración guardada - credenciales eliminadas');
      }
      
      console.log('Configuraciones guardadas exitosamente');
      console.log('==================================');
      
      setShowConfigModal(false);
    } catch (error) {
      console.error('Error saving settings:', error);
      Alert.alert('Error', 'No se pudieron guardar las configuraciones');
    }
  };

  const saveCurrentSettings = async () => {
    try {
      const settings: AppSettings = {
        serverUrl,
        fontSize,
        rememberUser,
        connectedMode,
      };
      
      await StorageService.saveAppSettings(settings);
      
      // Guardar o eliminar usuario recordado según la configuración
      if (rememberUser && username.trim()) {
        await StorageService.saveRememberedUser(username.trim());
      } else if (!rememberUser) {
        // Si se desactiva recordar usuario, eliminar tanto usuario como credenciales
        await StorageService.removeRememberedUser();
        await StorageService.removeRememberedCredentials();
        console.log('Usuario y credenciales eliminados - recordar usuario desactivado');
      }
    } catch (error) {
      console.error('Error saving current settings:', error);
    }
  };

  // Función para sincronizar datos después del login exitoso
  const syncDataAfterLogin = async () => {
    try {
      console.log('=== SINCRONIZANDO DATOS DESPUÉS DEL LOGIN ===');
      
      // Limpiar datos de configuración existentes antes de sincronizar (preservar formularios respondidos)
      console.log('0. Limpiando datos de configuración...');
      try {
        const clearResult = await dbService.clearConfigurationData();
        if (clearResult.success) {
          console.log('✅ Datos de configuración eliminados (formularios respondidos preservados)');
        } else {
          console.error('❌ Error limpiando datos de configuración:', clearResult.error);
        }
      } catch (error) {
        console.error('❌ Error en limpieza de datos de configuración:', error);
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
          
          // Limpiar y guardar módulos
          const saveModulesResult = await dbService.saveFormModules(formsData);
          if (saveModulesResult.success) {
            console.log('✅ Módulos guardados en BD local');
            syncResults.modules = true;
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
                
                // Limpiar y guardar campos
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
          
          // Limpiar y guardar personas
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
          
          // Limpiar y guardar subtablas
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
      
      return successfulSyncs > 0; // Retornar true si al menos una sincronización fue exitosa
    } catch (error) {
      console.error('❌ Error general en sincronización:', error);
      return false;
    }
  };

  const handleDoubleTap = () => {
    setShowConfigModal(true);
    setConnectionResult(null); // Limpiar resultado anterior
  };

  const testConnection = async () => {
    if (!serverUrl.trim()) {
      setConnectionResult({
        success: false,
        message: 'Por favor ingrese una URL del servidor'
      });
      return;
    }

    setTestingConnection(true);
    setConnectionResult(null);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      try {
        const response = await fetch(serverUrl, {
          method: 'HEAD',
          signal: controller.signal,
          headers: {
            'Accept': 'application/json',
          }
        });
        
        clearTimeout(timeoutId);
        
        setConnectionResult({
          success: true,
          message: `Servidor accesible - HTTP ${response.status}`
        });
        return;
        
      } catch (fetchError: any) {
        clearTimeout(timeoutId);
        
        try {
          const loginController = new AbortController();
          const loginTimeoutId = setTimeout(() => loginController.abort(), 5000);
          
          const loginResponse = await fetch(`${serverUrl}/api/User/login`, {
            method: 'OPTIONS', // OPTIONS es menos restrictivo que HEAD
            signal: loginController.signal,
          });
          
          clearTimeout(loginTimeoutId);
          setConnectionResult({
            success: true,
            message: 'Endpoint de login accesible'
          });
          return;
          
                 } catch (loginError: any) {
           console.log('Test de login endpoint falló:', loginError.message);
         }
      }

      ApiService.updateBaseURL(serverUrl);
      const testResult = await ApiService.testConnection();
      
      if (testResult.success) {
        setConnectionResult(testResult);
        return;
      }

      setConnectionResult({
        success: false,
        message: 'No se puede conectar al servidor. Verifique:\n• URL correcta\n• Conexión a internet\n• Permisos de la app'
      });

    } catch (error: any) {

      setConnectionResult({
        success: false,
        message: `Error general: ${error.message || 'Test fallido'}`
      });
    } finally {
      setTestingConnection(false);
    }
  };

  const fontSizeOptions = Array.from({ length: 17 }, (_, i) => i + 8); // 8 a 24

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert('Error', 'Por favor ingresa usuario y contraseña');
      return;
    }

    setLoading(true);
    try {
      // Guardar configuraciones actuales antes del login
      await saveCurrentSettings();
      
      let response: any;

      if (connectedMode) {
        // MODO CONECTADO: Login normal con servidor
        console.log('Login en modo CONECTADO');
        response = await ApiService.login({ 
          username: username.trim(), 
          password: password.trim() 
        });

        // Si el login conectado es exitoso y "recordar usuario" está activado
        if (response.success && rememberUser) {
          try {
            // Guardar tanto usuario como contraseña para modo offline
            await StorageService.saveRememberedUser(username.trim());
            await StorageService.saveRememberedPassword(username.trim(), password.trim());
            console.log('Credenciales guardadas para modo offline');
          } catch (error) {
            console.error('Error guardando credenciales para offline:', error);
          }
        }
      } else {
        // MODO DESCONECTADO: Login offline con credenciales guardadas
        console.log('Login en modo DESCONECTADO');
        response = await ApiService.loginOffline({ 
          username: username.trim(), 
          password: password.trim() 
        });
      }

      if (response.success && response.user && response.token) {
        // Preparar datos de sesión
        let session: any;

        if (connectedMode && response.serverData) {
          // Sesión con datos del servidor (modo conectado)
          const serverExpiration = new Date(response.serverData.dateExpired).getTime();
          const loginTime = Date.now();
          
          session = {
            user: {
              ...response.user,
              serverUserId: response.serverData.userId,
              isActive: response.serverData.isActive,
              dateExpired: response.serverData.dateExpired,
            },
            token: response.serverData.token,
            loginTime,
            expiresAt: serverExpiration,
            isOnline: true,
            serverData: response.serverData,
          };
        } else {
          // Sesión offline (modo desconectado)
          const loginTime = Date.now();
          const offlineExpiration = loginTime + (7 * 24 * 60 * 60 * 1000); // 7 días para modo offline
          
          session = {
            user: response.user,
            token: response.token,
            loginTime,
            expiresAt: offlineExpiration,
            isOnline: false,
            offlineMode: true,
          };
        }
        
        console.log('=== DEBUG LOGIN SESSION ===');
        console.log('connectedMode:', connectedMode);
        console.log('isOnline in session:', session.isOnline);
        console.log('Guardando sesión:', connectedMode ? 'CONECTADA' : 'OFFLINE');
        console.log('===============================');
        await StorageService.saveUserSession(session);
        
        // Sincronizar datos después del login exitoso solo si está en modo conectado
        if (connectedMode && session.isOnline) {
          console.log('🔄 Iniciando sincronización de datos...');
          const syncSuccess = await syncDataAfterLogin();
          if (syncSuccess) {
            console.log('✅ Sincronización completada exitosamente');
          } else {
            console.log('⚠️ Sincronización completada con errores');
          }
        } else {
          console.log('📱 Modo offline - saltando sincronización');
        }

        navigation.replace('Main', { isFirstLogin: true });
      } else {
        const errorMessage = response.message || 'Error en las credenciales';
        Alert.alert('Error de Acceso', errorMessage);
      }
    } catch (error) {
      console.error('Error durante el login:', error);
      const errorMsg = connectedMode 
        ? 'Error de conexión. Verifique la URL del servidor en configuración.' 
        : 'Error en modo offline. Verifique sus credenciales guardadas.';
      Alert.alert('Error', errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header verde con icono y título */}
        <View style={styles.header}>
          <TouchableOpacity 
            onPress={handleDoubleTap}
            activeOpacity={0.8}
          >
            <Image 
              source={images.icon} 
              style={styles.logo}
              resizeMode="contain"
            />
          </TouchableOpacity>
          <Text style={styles.title}>COOPERATIVA AGRARIA</Text>
        </View>

        {/* Sección blanca con formulario */}
        <View style={styles.formContainer}>
          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.scrollViewContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.form}>
              {/* Campo Usuario */}
              <Text style={[styles.label, { fontSize: fontSize + 2 }]}>Usuario</Text>
              <TextInput
                style={[styles.input, { fontSize }]}
                placeholder=""
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
              />
              
              {/* Campo Contraseña */}
              <Text style={[styles.label, { fontSize: fontSize + 2 }]}>Contraseña</Text>
              <TextInput
                style={[styles.input, { fontSize }]}
                placeholder="Ingrese su contraseña"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
              />

              {/* Switches */}
              <View style={styles.switchContainer}>
                <View style={styles.switchItem}>
                  <View style={styles.switchTextContainer}>
                    <Text style={[styles.switchLabel, { fontSize }]}>Recordar usuario</Text>
                    <Text style={[styles.switchDescription, { fontSize: fontSize - 2 }]}>Guardar el último usuario utilizado</Text>
                  </View>
                  <Switch
                    value={rememberUser}
                    onValueChange={(value) => {
                      setRememberUser(value);
                      // Si se desactiva, limpiar usuario y credenciales recordadas inmediatamente
                      if (!value) {
                        StorageService.removeRememberedUser();
                        StorageService.removeRememberedCredentials();
                        console.log('Credenciales eliminadas - recordar usuario desactivado');
                      }
                    }}
                    trackColor={{ false: '#E0E0E0', true: CONFIG.COLORS.primary }}
                    thumbColor={rememberUser ? '#FFFFFF' : '#FFFFFF'}
                  />
                </View>

                <View style={styles.switchItem}>
                  <View style={styles.switchTextContainer}>
                    <Text style={[styles.switchLabel, { fontSize }]}>Modo conectado</Text>
                    <Text style={[styles.switchDescription, { fontSize: fontSize - 2 }]}>Trabajar con conexión a internet</Text>
                  </View>
                  <Switch
                    value={connectedMode}
                    onValueChange={setConnectedMode}
                    trackColor={{ false: '#E0E0E0', true: CONFIG.COLORS.primary }}
                    thumbColor={connectedMode ? '#FFFFFF' : '#FFFFFF'}
                  />
                </View>
              </View>

              {/* Botón de login */}
              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleLogin}
                disabled={loading}
              >
                <View style={styles.buttonContent}>
                  {loading && (
                    <ActivityIndicator 
                      size="small" 
                      color="#FFFFFF" 
                      style={styles.buttonSpinner}
                    />
                  )}
                  <Text style={[styles.buttonText, { fontSize: fontSize + 2 }]}>
                    {loading 
                      ? (connectedMode ? 'Conectando...' : 'Validando...') 
                      : (connectedMode ? 'Iniciar Sesión' : 'Iniciar Offline')
                    }
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>

      {/* Modal de Configuración */}
      <Modal
        visible={showConfigModal}
        animationType="none"
        transparent={true}
        onRequestClose={() => setShowConfigModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <ScrollView style={styles.modalContent}>
              <Text style={styles.modalTitle}>Configuración</Text>
              
              {/* URL del Servidor */}
              <View style={styles.configSection}>
                <Text style={styles.configLabel}>URL del Servidor</Text>
                <TextInput
                  style={styles.configInput}
                  value={serverUrl}
                  onChangeText={(text) => {
                    setServerUrl(text);
                    setConnectionResult(null); // Limpiar resultado cuando cambie la URL
                  }}
                  placeholder="http://apiform.sisquipu.com"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                
                {/* Botón para probar conexión */}
                <TouchableOpacity
                  style={[
                    styles.testConnectionButton,
                    testingConnection && styles.testConnectionButtonDisabled
                  ]}
                  onPress={testConnection}
                  disabled={testingConnection}
                >
                  <View style={styles.testConnectionButtonContent}>
                    {testingConnection && (
                      <ActivityIndicator 
                        size="small" 
                        color="#FFFFFF" 
                        style={styles.testConnectionSpinner}
                      />
                    )}
                    <Text style={styles.testConnectionButtonText}>
                      {testingConnection ? 'Probando...' : 'Probar Conexión'}
                    </Text>
                  </View>
                </TouchableOpacity>

                {/* Resultado del test */}
                {connectionResult && (
                  <View style={[
                    styles.connectionResult,
                    connectionResult.success ? styles.connectionSuccess : styles.connectionError
                  ]}>
                    <Text style={[
                      styles.connectionResultText,
                      connectionResult.success ? styles.connectionSuccessText : styles.connectionErrorText
                    ]}>
                      {connectionResult.success ? '✅' : '❌'} {connectionResult.message}
                    </Text>
                  </View>
                )}
              </View>

              {/* Tamaño de Fuente */}
              <View style={styles.configSection}>
                <Text style={styles.configLabel}>Tamaño de Fuente</Text>
                <TouchableOpacity
                  style={styles.fontSizeSelector}
                  onPress={() => setShowFontSizeDropdown(!showFontSizeDropdown)}
                >
                  <Text style={styles.fontSizeSelectorText}>{fontSize}px</Text>
                  <Text style={styles.dropdownArrow}>{showFontSizeDropdown ? '▲' : '▼'}</Text>
                </TouchableOpacity>
                
                {showFontSizeDropdown && (
                  <View style={styles.fontSizeDropdown}>
                    <ScrollView style={styles.fontSizeOptions} nestedScrollEnabled>
                      {fontSizeOptions.map((size) => (
                        <TouchableOpacity
                          key={size}
                          style={[
                            styles.fontSizeOption,
                            fontSize === size && styles.selectedFontSize
                          ]}
                          onPress={() => {
                            setFontSize(size);
                            setShowFontSizeDropdown(false);
                          }}
                        >
                          <Text style={[
                            styles.fontSizeOptionText,
                            fontSize === size && styles.selectedFontSizeText
                          ]}>
                            {size}px
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}

                {/* Previsualización del tamaño de texto */}
                <View style={styles.previewContainer}>
                  <Text style={styles.previewLabel}>Vista previa:</Text>
                  <View style={styles.previewTextContainer}>
                    <Text style={[styles.previewText, { fontSize }]}>
                      Este es un ejemplo del tamaño de texto ({fontSize}px)
                    </Text>
                    <Text style={[styles.previewSubtext, { fontSize: fontSize - 2 }]}>
                      Texto secundario más pequeño
                    </Text>
                  </View>
                </View>
              </View>

              {/* Botones */}
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => setShowConfigModal(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={saveSettings}
                >
                  <Text style={styles.saveButtonText}>Guardar</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Overlay de Loading */}
      {loading && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator 
              size="large" 
              color={CONFIG.COLORS.primary} 
              style={styles.loadingSpinner}
            />
            <Text style={styles.loadingText}>
              {connectedMode ? 'Conectando con el servidor...' : 'Validando credenciales offline...'}
            </Text>
            <Text style={styles.loadingSubtext}>
              {connectedMode ? 'Sincronizando datos...' : 'Por favor espere'}
            </Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: CONFIG.COLORS.primary,
  },
  container: {
    flex: 1,
    backgroundColor: CONFIG.COLORS.primary,
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  header: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 30,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 1,
  },
  formContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingTop: 40,
    paddingHorizontal: 30,
    paddingBottom: 50,
    minHeight: '60%',
  },
  form: {
    flex: 1,
  },
  label: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
    marginTop: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
    color: '#333333',
  },
  switchContainer: {
    marginTop: 30,
    marginBottom: 30,
  },
  switchItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
  },
  switchTextContainer: {
    flex: 1,
    marginRight: 15,
  },
  switchLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  switchDescription: {
    fontSize: 14,
    color: '#666666',
  },
  button: {
    backgroundColor: CONFIG.COLORS.primary,
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#A0A0A0',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSpinner: {
    marginRight: 10,
  },
  // Estilos del Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '90%',
    maxHeight: '80%',
  },
  modalContent: {
    padding: 20,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
    textAlign: 'center',
    marginBottom: 30,
  },
  configSection: {
    marginBottom: 25,
  },
  configLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  configInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
    backgroundColor: '#FFFFFF',
    color: '#333333',
  },
  fontSizeSelector: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    padding: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  fontSizeSelectorText: {
    fontSize: 16,
    color: '#333333',
  },
  dropdownArrow: {
    fontSize: 12,
    color: '#666666',
  },
  fontSizeDropdown: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    marginTop: 5,
    backgroundColor: '#FFFFFF',
    maxHeight: 150,
  },
  fontSizeOptions: {
    maxHeight: 150,
  },
  fontSizeOption: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  selectedFontSize: {
    backgroundColor: CONFIG.COLORS.primary,
  },
  fontSizeOptionText: {
    fontSize: 16,
    color: '#333333',
    textAlign: 'center',
  },
  selectedFontSizeText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  // Estilos para la previsualización
  previewContainer: {
    marginTop: 15,
    padding: 15,
    backgroundColor: '#F8F8F8',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8E8E8',
  },
  previewLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666666',
    marginBottom: 10,
  },
  previewTextContainer: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  previewText: {
    color: '#333333',
    marginBottom: 5,
    fontWeight: '500',
  },
  previewSubtext: {
    color: '#666666',
    fontStyle: 'italic',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 30,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#F0F0F0',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginRight: 10,
  },
  cancelButtonText: {
    fontSize: 16,
    color: '#666666',
    fontWeight: 'bold',
  },
  saveButton: {
    flex: 1,
    backgroundColor: CONFIG.COLORS.primary,
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginLeft: 10,
  },
  saveButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  // Estilos para el test de conexión
  testConnectionButton: {
    backgroundColor: '#2196F3',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  testConnectionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  testConnectionButtonDisabled: {
    backgroundColor: '#9E9E9E',
  },
  testConnectionButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  testConnectionSpinner: {
    marginRight: 8,
  },
  connectionResult: {
    marginTop: 10,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  connectionSuccess: {
    backgroundColor: '#E8F5E8',
    borderColor: '#4CAF50',
  },
  connectionError: {
    backgroundColor: '#FFEBEE',
    borderColor: '#F44336',
  },
  connectionResultText: {
    fontSize: 14,
    fontWeight: '500',
  },
  connectionSuccessText: {
    color: '#2E7D32',
  },
  connectionErrorText: {
    color: '#C62828',
  },
  // Estilos para el indicador de modo
  modeIndicator: {
    backgroundColor: '#F0F8FF',
    padding: 10,
    borderRadius: 8,
    marginTop: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E0E8F0',
    alignItems: 'center',
  },
  modeText: {
    color: '#4A6741',
    fontWeight: '600',
    textAlign: 'center',
  },
  // Estilos para el overlay de loading
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  loadingContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    minWidth: 200,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  loadingSpinner: {
    marginBottom: 15,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    textAlign: 'center',
    marginBottom: 8,
  },
  loadingSubtext: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
  },
});

export default LoginScreen; 