import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
  PermissionsAndroid,
  ActivityIndicator,
  Linking
} from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import { BaseInputProps, commonStyles } from '../common';
import { CONFIG } from '../../../../config';

interface LocationData {
  latitude: number;
  longitude: number;
  altitude: number;
}

// Variable global para almacenar la navegación (mantener para compatibilidad)
let globalNavigation: any = null;

export const setGpsNavigation = (navigation: any) => {
  globalNavigation = navigation;
};

export const GpsInput: React.FC<BaseInputProps> = ({ field, value, onChange, error }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [hasLocationPermission, setHasLocationPermission] = useState(false);
  const [_debugInfo, setDebugInfo] = useState<string>('');
  const [locationAttempt, setLocationAttempt] = useState(0);
  const [_permissionRequested, setPermissionRequested] = useState(false);
  const [showMapLoader, setShowMapLoader] = useState(false);

  // Verificar permisos al inicializar
  useEffect(() => {
    checkInitialPermissions();
  }, []);

  const checkInitialPermissions = async () => {
    if (Platform.OS === 'android') {
      try {
        const result = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
        );
        setHasLocationPermission(result);
        setDebugInfo(`Estado inicial: ${result ? 'Permisos ✅' : 'Sin permisos ❌'}`);
        console.log('📋 Estado inicial de permisos:', result);
      } catch (error) {
        console.error('Error verificando permisos iniciales:', error);
        setDebugInfo('Error verificando permisos iniciales');
      }
    } else {
      setHasLocationPermission(true);
      setDebugInfo('iOS - Permisos automáticos');
    }
  };

  //Convierte string a LocationData
  const parseLocationValue = (locationString: string): LocationData | null => {
    try {
      const parsed = JSON.parse(locationString);
      if (parsed.latitude && parsed.longitude) {
        return {
          latitude: parseFloat(parsed.latitude),
          longitude: parseFloat(parsed.longitude),
          altitude: parsed.altitude ? parseFloat(parsed.altitude) : 0,
        };
      }
    } catch (error) {
      console.log('Error parsing location:', error);
    }
    return null;
  };

  //Solicita permisos
  const requestLocationPermission = async (): Promise<boolean> => {
    if (Platform.OS !== 'android') {
      setHasLocationPermission(true);
      setDebugInfo('✅ iOS - Permisos automáticos');
      return true;
    }

    try {
      console.log('🔍 Solicitando permisos de ubicación...');
      setDebugInfo('Solicitando permisos de ubicación...');
      setPermissionRequested(true);

      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Permisos de Ubicación GPS',
          message: 'Esta aplicación necesita acceso a la ubicación para obtener coordenadas GPS.\n\nEsto permitirá capturar su ubicación actual para completar el formulario.',
          buttonNeutral: 'Preguntar después',
          buttonNegative: 'Denegar',
          buttonPositive: 'Permitir',
        }
      );

      console.log('📱 Resultado de solicitud de permisos:', granted);
      setDebugInfo(`Resultado: ${granted}`);

      const isGranted = granted === PermissionsAndroid.RESULTS.GRANTED;
      setHasLocationPermission(isGranted);

      if (isGranted) {
        setDebugInfo('✅ Permisos concedidos');
        return true;
      } else {
        setDebugInfo('❌ Permisos denegados por el usuario');
        return false;
      }
    } catch (err) {
      console.error('Error solicitando permisos:', err);
      setDebugInfo(`Error: ${err}`);
      setHasLocationPermission(false);
      return false;
    }
  };


  //Verifica permisos 
  const checkAndRequestPermissions = async (): Promise<boolean> => {
    if (Platform.OS !== 'android') {
      return true;
    }

    try {
      // Siempre verificar el estado actual
      const currentState = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
      );

      console.log('🔍 Estado actual de permisos:', currentState);
      setDebugInfo(`Verificando permisos: ${currentState ? 'Concedidos' : 'Denegados'}`);

      if (currentState === true) {
        setHasLocationPermission(true);
        setDebugInfo('✅ Permisos ya concedidos');
        return true;
      }

      // Si no tenemos permisos, solicitarlos
      setDebugInfo('Permisos requeridos - Solicitando...');
      const granted = await requestLocationPermission();

      if (!granted) {
        // Mostrar opciones cuando se deniegan los permisos
        Alert.alert(
          'Permisos de Ubicación Requeridos',
          'Para capturar su ubicación GPS, necesitamos acceso a la ubicación.\n\n¿Qué desea hacer?',
          [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Solicitar de nuevo', onPress: () => requestLocationPermission() },
            { text: 'Abrir Configuración', onPress: () => Linking.openSettings() }
          ]
        );
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error en checkAndRequestPermissions:', error);
      setDebugInfo(`Error: ${error}`);
      return false;
    }
  };

  const tryLocationWithFallback = async (useHighAccuracy: boolean = false) => {
    const currentAttempt = locationAttempt + 1;
    setLocationAttempt(currentAttempt);

    console.log(`🚀 Intento ${currentAttempt} - Alta precisión: ${useHighAccuracy}`);
    setDebugInfo(`Intento ${currentAttempt} - ${useHighAccuracy ? 'GPS preciso' : 'Ubicación rápida'}`);

    return new Promise<any>((resolve, reject) => {
      // Configuración optimizada para velocidad vs precisión
      const timeout = useHighAccuracy ? 25000 : 60000; // 60 s y 20 s
      const maximumAge = useHighAccuracy ? 15000 : 30000; // Cache más largo para ubicación rápida

      Geolocation.getCurrentPosition(
        (position) => {
          console.log(`✅ Ubicación obtenida (intento ${currentAttempt}):`, position);
          setDebugInfo(`✅ Ubicación obtenida (${useHighAccuracy ? 'GPS' : 'Rápida'})`);
          resolve(position);
        },
        (error) => {
          console.log(`❌ Error intento ${currentAttempt}:`, error);
          setDebugInfo(`❌ Error intento ${currentAttempt}: ${error.message}`);
          reject(error);
        },
        {
          enableHighAccuracy: useHighAccuracy,
          timeout: timeout,
          maximumAge: maximumAge,
          distanceFilter: useHighAccuracy ? 5 : 100, // Mayor distancia para ubicación rápida
        }
      );
    });
  };

  const processLocation = (position: any) => {
    const locationData = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      altitude: position.coords.altitude || 0,
    };

    const locationString = JSON.stringify({
      latitude: locationData.latitude.toFixed(6),
      longitude: locationData.longitude.toFixed(6),
      altitude: locationData.altitude.toFixed(2),
    });

    onChange(locationString);
    setIsLoading(false);
    setDebugInfo(`✅ Lat: ${locationData.latitude.toFixed(6)}, Lng: ${locationData.longitude.toFixed(6)}`);

    const accuracyText = position.coords.accuracy ? `${position.coords.accuracy.toFixed(2)}m` : 'No disponible';
    const sourceText = position.coords.accuracy && position.coords.accuracy < 20 ? 'GPS' : 'Red/WiFi';

    Alert.alert(
      'Ubicación Capturada',
      `¡Coordenadas obtenidas exitosamente!\n\nLatitud: ${locationData.latitude.toFixed(6)}\nLongitud: ${locationData.longitude.toFixed(6)}\nAltitud: ${locationData.altitude.toFixed(2)}m\n\nPrecisión: ${accuracyText}\nFuente: ${sourceText}`,
      [{ text: 'OK' }]
    );
  };

  const getCurrentLocation = async () => {
    console.log('🚀 Iniciando captura de ubicación...');
    setIsLoading(true);
    setLocationAttempt(0);
    setDebugInfo('Iniciando captura de ubicación rápida...');

    try {
      // SIEMPRE verificar y solicitar permisos al tocar el botón
      const hasPermission = await checkAndRequestPermissions();
      if (!hasPermission) {
        setIsLoading(false);
        setDebugInfo('❌ Sin permisos - Captura cancelada');
        return;
      }

      // Configurar Geolocation para dispositivos físicos
      console.log('⚙️ Configurando Geolocation para dispositivo físico...');
      setDebugInfo('Configurando GPS para dispositivo físico...');

      if (Platform.OS === 'android') {
        Geolocation.setRNConfiguration({
          skipPermissionRequests: true, // Ya manejamos permisos manualmente
          authorizationLevel: 'whenInUse',
          enableBackgroundLocationUpdates: false,
          locationProvider: 'auto',
        });
      }

      try {
        // Intento 1: Ubicación rápida (15 segundos) - MENOS PRECISA PERO MÁS RÁPIDA
        console.log('📍 Intento 1: Ubicación rápida...');
        setDebugInfo('Intento 1: Ubicación rápida (puede tardar hasta 15s)...');
        const position = await tryLocationWithFallback(false);

        // ✅ Si el primer intento es exitoso, procesar inmediatamente y terminar
        console.log('✅ Primer intento exitoso, procesando ubicación...');
        processLocation(position);
        return; // IMPORTANTE: Terminar aquí para evitar el segundo intento

      } catch (error) {
        console.log('⚠️ Ubicación rápida falló, intentando GPS preciso...');

        try {
          // Intento 2: GPS preciso (más lento pero más exacto)
          console.log('📍 Intento 2: GPS preciso...');
          setDebugInfo('Intento 2: GPS preciso (más lento pero más exacto)...');
          const position = await tryLocationWithFallback(true);

          // ✅ Si el segundo intento es exitoso, procesar ubicación
          console.log('✅ Segundo intento exitoso, procesando ubicación...');
          processLocation(position);
          return;

        } catch (networkError: any) {
          console.log('❌ Ambos intentos fallaron');
          setIsLoading(false);

          let errorMessage = 'No se pudo obtener la ubicación';
          let troubleshooting = '';

          if (networkError.code === 3) {
            errorMessage = 'Tiempo de espera agotado';
            troubleshooting = 'Para dispositivos físicos:\n\n• Salga a un lugar abierto (exterior)\n• Mantenga el GPS activado por unos minutos\n• Asegúrese de tener conexión a internet\n• El primer GPS puede tardar hasta 2 minutos';
          } else if (networkError.code === 2) {
            errorMessage = 'Servicios de ubicación no disponibles';
            troubleshooting = 'Verifique que:\n• El GPS esté activado\n• Los servicios de Google Play estén actualizados\n• Tenga conexión a internet\n• Esté en un lugar abierto';
          } else if (networkError.code === 1) {
            errorMessage = 'Permisos insuficientes';
            troubleshooting = 'Parece que los permisos no se aplicaron correctamente:\n• Abra Configuración > Aplicaciones > Esta App > Permisos\n• Habilite "Ubicación"\n• Reinicie la aplicación';
          } else {
            errorMessage = 'Error de ubicación';
            troubleshooting = 'Intente:\n• Reiniciar la aplicación\n• Verificar permisos de ubicación\n• Salir a un lugar abierto\n• Esperar unos minutos antes de reintentar';
          }

          setDebugInfo(`❌ ${errorMessage}`);

          Alert.alert(
            'Error de Ubicación',
            `${errorMessage}\n\n${troubleshooting}`,
            [
              { text: 'Reintentar', onPress: () => getCurrentLocation() },
              { text: 'Configuración', onPress: () => Linking.openSettings() },
              { text: 'Cancelar', style: 'cancel' }
            ]
          );
          return;
        }
      }

    } catch (error) {
      console.error('💥 Error inesperado:', error);
      setIsLoading(false);
      setDebugInfo(`💥 Error: ${error}`);
      Alert.alert(
        'Error Inesperado',
        'Ocurrió un error al acceder al GPS. Intente reiniciar la aplicación.',
        [
          { text: 'Reintentar', onPress: () => getCurrentLocation() },
          { text: 'Cancelar', style: 'cancel' }
        ]
      );
    }
  };

  const handleClearLocation = () => {
    Alert.alert(
      'Eliminar Ubicación',
      '¿Está seguro que desea eliminar la ubicación guardada?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar', onPress: () => {
            onChange(null);
            setDebugInfo('Ubicación eliminada');
            setLocationAttempt(0);
          }
        }
      ]
    );
  };

  const handlePermissionHelp = () => {
    Alert.alert(
      'Ayuda con Permisos',
      'Para que la aplicación pueda acceder a su ubicación GPS:\n\n1. Toque "Capturar Ubicación GPS"\n2. Cuando aparezca la solicitud de permisos, toque "Permitir"\n3. Si ya denegó los permisos, puede ir a Configuración > Aplicaciones > Esta App > Permisos y habilitar "Ubicación"',
      [
        { text: 'Abrir Configuración', onPress: () => Linking.openSettings() },
        { text: 'Entendido', style: 'cancel' }
      ]
    );
  };

  const handleMapLocationCapture = async () => {
    console.log('🗺️ Iniciando captura de ubicación para mapa...');
    setShowMapLoader(true);

    try {
      // Verificar y solicitar permisos
      const hasPermission = await checkAndRequestPermissions();
      if (!hasPermission) {
        setShowMapLoader(false);
        setDebugInfo('❌ Sin permisos - Captura cancelada');
        return;
      }

      // Configurar Geolocation
      if (Platform.OS === 'android') {
        Geolocation.setRNConfiguration({
          skipPermissionRequests: true,
          authorizationLevel: 'whenInUse',
          enableBackgroundLocationUpdates: false,
          locationProvider: 'auto',
        });
      }


      // Procesar la ubicación y navegar al mapa
      let locationData;
      // Obtener ubicación rapida para el mapa
      const position = await tryLocationWithFallback(false);
      locationData = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        altitude: position.coords.altitude || 0,
      };

      const locationString = JSON.stringify({
        latitude: locationData.latitude.toFixed(6),
        longitude: locationData.longitude.toFixed(6),
        altitude: locationData.altitude.toFixed(2),
      });

      // Guardar la ubicación en el formulario
      onChange(locationString);

      // Navegar a la pantalla de mapa
      if (globalNavigation) {
        globalNavigation.navigate('GpsMap', {
          initialValue: locationString,
          onLocationSelected: (selectedLocation: string) => {
            console.log('📍 Ubicación seleccionada del mapa:', selectedLocation);
            onChange(selectedLocation);
          }
        });
      } else {
        console.warn('⚠️ Navegación no disponible para el mapa');
        Alert.alert(
          'Error de Navegación',
          'No se pudo abrir la pantalla del mapa. Intente nuevamente.'
        );
      }

    } catch (error: any) {
      console.error('❌ Error obteniendo ubicación para mapa:', error);
      setShowMapLoader(false);

      let errorMessage = 'No se pudo obtener la ubicación para el mapa';
      let troubleshooting = '';

      if (error.code === 3) {
        errorMessage = 'Tiempo de espera agotado';
        troubleshooting = 'Para obtener una ubicación precisa:\n\n• Salga a un lugar abierto (exterior)\n• Mantenga el GPS activado por unos minutos\n• Asegúrese de tener conexión a internet\n• El primer GPS puede tardar hasta 2 minutos';
      } else if (error.code === 2) {
        errorMessage = 'Servicios de ubicación no disponibles';
        troubleshooting = 'Verifique que:\n• El GPS esté activado\n• Los servicios de Google Play estén actualizados\n• Tenga conexión a internet\n• Esté en un lugar abierto';
      } else if (error.code === 1) {
        errorMessage = 'Permisos insuficientes';
        troubleshooting = 'Parece que los permisos no se aplicaron correctamente:\n• Abra Configuración > Aplicaciones > Esta App > Permisos\n• Habilite "Ubicación"\n• Reinicie la aplicación';
      } else {
        errorMessage = 'Error de ubicación';
        troubleshooting = 'Intente:\n• Reiniciar la aplicación\n• Verificar permisos de ubicación\n• Salir a un lugar abierto\n• Esperar unos minutos antes de reintentar';
      }

      Alert.alert(
        errorMessage,
        troubleshooting,
        [
          { text: 'Entendido', style: 'cancel' },
          { text: 'Reintentar', onPress: () => handleMapLocationCapture() }
        ]
      );
    }
  };

  const locationData = value ? parseLocationValue(value) : null;

  // Verificar si es un componente de mapa
  const isMapComponent = field.dataDef === 'Maps';

  return (
    <View style={commonStyles.inputContainer}>
      <Text style={commonStyles.label}>
        {field.description}
        {field.requiered && <Text style={commonStyles.required}> *</Text>}
      </Text>

      {/* Debug info */}
      {/* {debugInfo && (
        <View style={styles.debugContainer}>
          <Text style={styles.debugText}>🔧 Debug: {debugInfo}</Text>
          {isLoading && locationAttempt > 0 && (
            <Text style={styles.debugText}>⏱️ Intento {locationAttempt}/2</Text>
          )}
          {permissionRequested && (
            <Text style={styles.debugText}>📱 Permisos solicitados</Text>
          )}
        </View>
      )} */}

      {isMapComponent ? (
        // Componente de mapa con loader
        <View style={styles.mapContainer}>
          {showMapLoader ? (
            // Loader mientras se captura la ubicación
            <View style={styles.mapLoaderContainer}>
              <ActivityIndicator size="large" color={CONFIG.COLORS.primary} />
              <Text style={styles.mapLoaderText}>Capturando ubicación GPS...</Text>
              <Text style={styles.mapLoaderSubtext}>Por favor espere, esto puede tomar unos segundos</Text>
            </View>
          ) : locationData ? (
            // Mostrar ubicación capturada con opción de abrir mapa
            <View style={styles.locationContainer}>
              <View style={styles.locationHeader}>
                <Text style={styles.locationTitle}>🗺️ Ubicación del Mapa</Text>
                <Text style={styles.locationStatus}>✅ Capturada</Text>
              </View>

              <View style={styles.coordsContainer}>
                <View style={styles.coordRow}>
                  <Text style={styles.coordLabel}>Latitud:</Text>
                  <Text style={styles.coordValue}>{locationData.latitude.toFixed(6)}</Text>
                </View>
                <View style={styles.coordRow}>
                  <Text style={styles.coordLabel}>Longitud:</Text>
                  <Text style={styles.coordValue}>{locationData.longitude.toFixed(6)}</Text>
                </View>
                <View style={styles.coordRow}>
                  <Text style={styles.coordLabel}>Altitud:</Text>
                  <Text style={styles.coordValue}>{locationData.altitude.toFixed(2)}m</Text>
                </View>
              </View>

              <View style={styles.buttonContainer}>
                <TouchableOpacity
                  style={styles.updateButton}
                  onPress={handleMapLocationCapture}
                  disabled={showMapLoader}
                >
                  <Text style={styles.updateButtonText}>🗺️ Abrir Mapa</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.clearButton}
                  onPress={handleClearLocation}
                  disabled={showMapLoader}
                >
                  <Text style={styles.clearButtonText}>🗑️ Eliminar</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            // Botón para iniciar captura de ubicación para mapa
            <TouchableOpacity
              style={styles.getLocationButton}
              onPress={handleMapLocationCapture}
              disabled={showMapLoader}
            >
              <Text style={styles.getLocationIcon}>🗺️</Text>
              <Text style={styles.getLocationText}>Capturar Ubicación para Mapa</Text>
              <Text style={styles.getLocationSubtext}>
                {hasLocationPermission ? 'Toque para obtener coordenadas y abrir mapa' : 'Toque para solicitar permisos y capturar'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        // Componente GPS normal (comportamiento existente)
        <>
          {locationData ? (
            // Mostrar ubicación guardada
            <View style={styles.locationContainer}>
              <View style={styles.locationHeader}>
                <Text style={styles.locationTitle}>📍 Ubicación GPS</Text>
                <Text style={styles.locationStatus}>✅ Guardada</Text>
              </View>

              <View style={styles.coordsContainer}>
                <View style={styles.coordRow}>
                  <Text style={styles.coordLabel}>Latitud:</Text>
                  <Text style={styles.coordValue}>{locationData.latitude.toFixed(6)}</Text>
                </View>
                <View style={styles.coordRow}>
                  <Text style={styles.coordLabel}>Longitud:</Text>
                  <Text style={styles.coordValue}>{locationData.longitude.toFixed(6)}</Text>
                </View>
                <View style={styles.coordRow}>
                  <Text style={styles.coordLabel}>Altitud:</Text>
                  <Text style={styles.coordValue}>{locationData.altitude.toFixed(2)}m</Text>
                </View>
              </View>

              <View style={styles.buttonContainer}>
                <TouchableOpacity
                  style={styles.updateButton}
                  onPress={getCurrentLocation}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.updateButtonText}>🔄 Actualizar</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.clearButton}
                  onPress={handleClearLocation}
                  disabled={isLoading}
                >
                  <Text style={styles.clearButtonText}>🗑️ Eliminar</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            // Mostrar botón para obtener ubicación
            <TouchableOpacity
              style={styles.getLocationButton}
              onPress={getCurrentLocation}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <ActivityIndicator size="small" color={CONFIG.COLORS.primary} />
                  <Text style={styles.getLocationTextLoading}>
                    {locationAttempt === 1 ? 'Obteniendo ubicación rápida...' :
                      locationAttempt === 2 ? 'Obteniendo GPS preciso...' :
                        'Obteniendo ubicación...'}
                  </Text>
                </>
              ) : (
                <>
                  <Text style={styles.getLocationIcon}>📍</Text>
                  <Text style={styles.getLocationText}>Capturar Ubicación GPS</Text>
                  <Text style={styles.getLocationSubtext}>
                    {hasLocationPermission ? 'Toque para obtener coordenadas' : 'Toque para solicitar permisos y capturar'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </>
      )}

      {/* Información de permisos y consejos */}
      <View style={styles.permissionInfo}>
        <Text style={styles.permissionText}>
          Permisos: {hasLocationPermission ? '✅ Concedidos' : '❌ Requeridos'}
        </Text>
        {!hasLocationPermission && (
          <TouchableOpacity onPress={handlePermissionHelp} style={styles.helpButton}>
            <Text style={styles.helpButtonText}>❓ Ayuda con permisos</Text>
          </TouchableOpacity>
        )}
        {!locationData && hasLocationPermission && (
          <Text style={styles.tipsText}>
            💡 Para mejor precisión: salga a un lugar abierto (la ubicación rápida es menos precisa pero más veloz)
          </Text>
        )}
      </View>

      {error && <Text style={commonStyles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  debugContainer: {
    backgroundColor: '#FFF3CD',
    padding: 8,
    borderRadius: 4,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#FFB020',
  },
  debugText: {
    fontSize: 12,
    color: '#856404',
    fontFamily: 'monospace',
  },
  locationContainer: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 16,
    backgroundColor: '#FFFFFF',
  },
  locationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  locationTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: CONFIG.COLORS.secondaryText,
  },
  locationStatus: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '600',
  },
  coordsContainer: {
    marginBottom: 16,
  },
  coordRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  coordLabel: {
    fontSize: 14,
    color: CONFIG.COLORS.gray,
    fontWeight: '500',
  },
  coordValue: {
    fontSize: 14,
    color: CONFIG.COLORS.secondaryText,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  updateButton: {
    flex: 1,
    backgroundColor: CONFIG.COLORS.primary,
    paddingVertical: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  updateButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  clearButton: {
    flex: 1,
    backgroundColor: '#F8F8F8',
    paddingVertical: 12,
    borderRadius: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  clearButtonText: {
    color: '#FF4444',
    fontSize: 14,
    fontWeight: '600',
  },
  getLocationButton: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 24,
    alignItems: 'center',
    backgroundColor: '#F8F8F8',
    borderStyle: 'dashed',
  },
  getLocationIcon: {
    fontSize: 40,
    marginBottom: 8,
  },
  getLocationText: {
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
    fontWeight: '600',
    marginBottom: 4,
  },
  getLocationSubtext: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
  getLocationTextLoading: {
    fontSize: 14,
    color: CONFIG.COLORS.primary,
    fontWeight: '600',
    marginLeft: 8,
  },
  permissionInfo: {
    marginTop: 8,
    padding: 8,
    backgroundColor: '#F0F0F0',
    borderRadius: 4,
  },
  permissionText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  helpButton: {
    marginTop: 4,
    paddingVertical: 4,
    alignItems: 'center',
  },
  helpButtonText: {
    fontSize: 12,
    color: CONFIG.COLORS.primary,
    textDecorationLine: 'underline',
  },
  tipsText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginTop: 4,
    fontStyle: 'italic',
  },
  mapContainer: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 16,
    backgroundColor: '#FFFFFF',
  },
  mapLoaderContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  mapLoaderText: {
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
    marginTop: 10,
  },
  mapLoaderSubtext: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
}); 