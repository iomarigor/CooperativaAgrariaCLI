import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import { WebView } from 'react-native-webview';
import Geolocation from '@react-native-community/geolocation';
import { CONFIG } from '../config';

interface GpsMapScreenProps {
  navigation: any;
  route: {
    params: {
      initialValue?: string;
      onLocationSelected: (location: string) => void;
    };
  };
}

interface LocationData {
  latitude: number;
  longitude: number;
  altitude: number;
}

const GpsMapScreen: React.FC<GpsMapScreenProps> = ({ navigation, route }) => {
  const { initialValue, onLocationSelected } = route.params;
  
  const [currentLocation, setCurrentLocation] = useState<LocationData | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasLocationPermission, setHasLocationPermission] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [webViewKey, setWebViewKey] = useState(0); // Para forzar re-render del WebView

  const checkLocationPermission = useCallback(async () => {
    if (Platform.OS !== 'android') {
      setHasLocationPermission(true);
      return;
    }

    try {
      // Verificar permisos existentes
      const hasFineLocation = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
      );
      
      const hasCoarseLocation = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION
      );
      
      if (hasFineLocation || hasCoarseLocation) {
        setHasLocationPermission(true);
        return;
      }

      // Solicitar permisos
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Permisos de Ubicación',
          message: 'Esta aplicación necesita acceso a la ubicación para mostrar su posición en el mapa.',
          buttonNeutral: 'Preguntar después',
          buttonNegative: 'Denegar',
          buttonPositive: 'Permitir',
        }
      );

      if (granted === PermissionsAndroid.RESULTS.GRANTED) {
        setHasLocationPermission(true);
      } else {
        // Intentar con permisos de ubicación aproximada
        const coarseGranted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
          {
            title: 'Permisos de Ubicación Aproximada',
            message: 'Permitir ubicación aproximada para usar el mapa.',
            buttonNeutral: 'Preguntar después',
            buttonNegative: 'Denegar',
            buttonPositive: 'Permitir',
          }
        );
        
        if (coarseGranted === PermissionsAndroid.RESULTS.GRANTED) {
          setHasLocationPermission(true);
        } else {
          setLocationError('Permisos de ubicación denegados');
        }
      }
    } catch (err) {
      console.warn('Error verificando permisos:', err);
      setLocationError('Error verificando permisos de ubicación');
    }
  }, []);

  const initializeLocation = useCallback(async () => {
    // Configurar Geolocation
    if (Platform.OS === 'android') {
      Geolocation.setRNConfiguration({
        skipPermissionRequests: false,
        authorizationLevel: 'whenInUse',
        enableBackgroundLocationUpdates: false,
      });
    }

    await checkLocationPermission();
  }, [checkLocationPermission]);

  const getCurrentLocation = useCallback(async () => {
    if (!hasLocationPermission) {
      Alert.alert(
        'Permisos Requeridos',
        'Necesitamos permisos de ubicación para mostrar su posición actual.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Solicitar Permisos', onPress: () => checkLocationPermission() }
        ]
      );
      return;
    }

    setLoading(true);
    setLocationError(null);

    try {
      // Configuración específica para Android
      if (Platform.OS === 'android') {
        Geolocation.setRNConfiguration({
          skipPermissionRequests: true,
          authorizationLevel: 'whenInUse',
          enableBackgroundLocationUpdates: false,
          locationProvider: 'auto',
        });
      }

      const position = await new Promise<any>((resolve, reject) => {
        Geolocation.getCurrentPosition(
          resolve,
          reject,
          {
            enableHighAccuracy: Platform.OS === 'android' ? false : true,
            timeout: Platform.OS === 'android' ? 30000 : 15000,
            maximumAge: Platform.OS === 'android' ? 60000 : 10000,
            distanceFilter: Platform.OS === 'android' ? 100 : 10,
          }
        );
      });

      const location = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        altitude: position.coords.altitude || 0,
      };

      console.log('Ubicación obtenida exitosamente:', location);
      setCurrentLocation(location);
      setSelectedLocation(location);
      setLoading(false);
      
      // Forzar re-render del WebView con nueva ubicación
      setWebViewKey(prev => prev + 1);
    } catch (error: any) {
      console.error('Error obteniendo ubicación:', error);
      setLocationError(`Error obteniendo ubicación: ${error.message}`);
      setLoading(false);
      
      // Usar ubicación por defecto si falla la obtención
      const defaultLocation = {
        latitude: -12.0464, // Lima, Perú (más relevante para la app)
        longitude: -77.0428,
        altitude: 0,
      };
      
      console.log('Usando ubicación por defecto:', defaultLocation);
      setCurrentLocation(defaultLocation);
      setSelectedLocation(defaultLocation);
      setWebViewKey(prev => prev + 1);
    }
  }, [hasLocationPermission, checkLocationPermission]);

  useEffect(() => {
    initializeLocation();
  }, [initializeLocation]);

  useEffect(() => {
    if (!hasLocationPermission) {
      return;
    }

    if (initialValue) {
      try {
        const parsed = JSON.parse(initialValue);
        if (parsed.latitude && parsed.longitude && 
            !isNaN(parseFloat(parsed.latitude)) && 
            !isNaN(parseFloat(parsed.longitude))) {
          
          const location = {
            latitude: parseFloat(parsed.latitude),
            longitude: parseFloat(parsed.longitude),
            altitude: parsed.altitude ? parseFloat(parsed.altitude) : 0,
          };
          
          // Validar que las coordenadas estén en rangos válidos
          if (location.latitude >= -90 && location.latitude <= 90 &&
              location.longitude >= -180 && location.longitude <= 180) {
            
            setSelectedLocation(location);
            setLoading(false);
            setWebViewKey(prev => prev + 1);
          } else {
            console.warn('Coordenadas fuera de rango válido, usando ubicación por defecto');
            getCurrentLocation();
          }
        } else {
          console.warn('Coordenadas inválidas en initialValue, usando ubicación por defecto');
          getCurrentLocation();
        }
      } catch (error) {
        console.log('Error parsing initial value:', error);
        getCurrentLocation();
      }
    } else {
      getCurrentLocation();
    }
  }, [initialValue, hasLocationPermission, getCurrentLocation]);

  const handleCenterOnCurrentLocation = useCallback(() => {
    try {
      if (currentLocation) {
        console.log('Centrando en ubicación actual:', currentLocation);
        setSelectedLocation(currentLocation);
        setWebViewKey(prev => prev + 1);
      } else {
        console.log('No hay ubicación actual, obteniendo nueva ubicación');
        getCurrentLocation();
      }
    } catch (error) {
      console.error('Error en handleCenterOnCurrentLocation:', error);
    }
  }, [currentLocation, getCurrentLocation]);

  const handleSaveLocation = useCallback(() => {
    try {
      if (selectedLocation) {
        const locationString = JSON.stringify({
          latitude: selectedLocation.latitude.toFixed(6),
          longitude: selectedLocation.longitude.toFixed(6),
          altitude: selectedLocation.altitude.toFixed(2),
        });
        
        onLocationSelected(locationString);
        navigation.goBack();
      }
    } catch (error) {
      console.error('Error en handleSaveLocation:', error);
      Alert.alert('Error', 'No se pudo guardar la ubicación. Intente nuevamente.');
    }
  }, [selectedLocation, onLocationSelected, navigation]);

  const handleCancel = useCallback(() => {
    try {
      navigation.goBack();
    } catch (error) {
      console.error('Error en handleCancel:', error);
    }
  }, [navigation]);

  // Generar URL de Google Maps con las coordenadas seleccionadas
  const getGoogleMapsUrl = () => {
    if (!selectedLocation) return '';
    
    const { latitude, longitude } = selectedLocation;
    //const url = `https://www.google.com/maps/@${latitude},${longitude}&z=15&hl=es&output=embed&markers=${latitude},${longitude}`;
    //const url = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=19/${latitude}/${longitude}&layer=mapnik`;
    //const url = `https://www.openstreetmap.org/export/embed.html?bbox=${latitude}%2C${longitude}%2C${latitude}%2C${longitude}&layer=mapnik`;
    //const url = `https://www.openstreetmap.org/?mlat=37.421998&mlon=-122.084055#map=15/37.421998/-122.084055`;
    //const url = `https://www.openstreetmap.org/export/embed.html?bbox=${longitude}%2C${latitude}%2C${longitude}%2C${latitude}&layer=mapnik`;
    const url = `https://www.openstreetmap.org/export/embed.html?bbox=${longitude}%2C${latitude}%2C${longitude}%2C${latitude}&layer=mapnik&marker=${longitude}%2C${latitude}`;

    console.log('Generando URL de Google Maps:', {
      coordinates: { latitude, longitude },
      url: url
    });
    
    return url;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={CONFIG.COLORS.primary} />
        <Text style={styles.loadingText}>Obteniendo ubicación...</Text>
        {locationError && (
          <Text style={styles.errorText}>{locationError}</Text>
        )}
      </View>
    );
  }

  // Validar que tengamos datos válidos antes de renderizar
  if (!selectedLocation) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={CONFIG.COLORS.primary} />
        <Text style={styles.loadingText}>Preparando mapa...</Text>
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={getCurrentLocation}
        >
          <Text style={styles.actionButtonText}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} onPress={handleCancel}>
          <Text style={styles.headerButtonText}>Cancelar</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Seleccionar Ubicación</Text>
        <TouchableOpacity style={styles.headerButton} onPress={handleSaveLocation}>
          <Text style={styles.headerButtonText}>Guardar</Text>
        </TouchableOpacity>
      </View>

      {/* Mapa con Google Maps iframe */}
      <View style={styles.mapContainer}>
        <WebView
          key={webViewKey}
          source={{ uri: getGoogleMapsUrl() }}
          style={styles.map}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
          cacheEnabled={false}
          incognito={true}
          scrollEnabled={false}
          bounces={false}
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          directionalLockEnabled={true}
          automaticallyAdjustContentInsets={false}
          contentInsetAdjustmentBehavior="never"
          renderLoading={() => (
            <View style={styles.webViewLoading}>
              <ActivityIndicator size="large" color={CONFIG.COLORS.primary} />
              <Text style={styles.webViewLoadingText}>Cargando mapa...</Text>
            </View>
          )}
          onLoadEnd={() => {
            console.log('Google Maps cargado correctamente');
            console.log('URL cargada:', getGoogleMapsUrl());
          }}
          onError={(syntheticEvent) => {
            const { nativeEvent } = syntheticEvent;
            console.error('Error en WebView:', nativeEvent);
          }}
        />
        
        {/* Marcador de ubicación en el centro del mapa */}
        <View style={styles.centerMarker}>
          <View style={styles.markerPin}>
            <View style={styles.markerDot} />
          </View>
          <View style={styles.markerTextContainer}>
            <Text style={styles.markerText}>📍 Tu ubicación</Text>
          </View>
        </View>
        
        {/* Overlay transparente para bloquear gestos */}
        <View style={styles.gestureBlocker} />
      </View>

      {/* Información de coordenadas */}
      <View style={styles.infoContainer}>
        <Text style={styles.infoTitle}>📍 Coordenadas seleccionadas</Text>
        <Text style={styles.mapProvider}>
          Mapa: OpenStreetMap
        </Text>
        {selectedLocation && (
          <View style={styles.coordsContainer}>
            <Text style={styles.coordText}>
              <Text style={styles.coordLabel}>Lat:</Text> {selectedLocation.latitude.toFixed(6)}
            </Text>
            <Text style={styles.coordText}>
              <Text style={styles.coordLabel}>Lng:</Text> {selectedLocation.longitude.toFixed(6)}
            </Text>
            <Text style={styles.coordText}>
              <Text style={styles.coordLabel}>Alt:</Text> {selectedLocation.altitude.toFixed(2)}m
            </Text>
          </View>
        )}
        {locationError && (
          <Text style={styles.errorText}>⚠️ {locationError}</Text>
        )}
      </View>

      {/* Botones de acción */}
      <View style={styles.actionContainer}>
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={handleCenterOnCurrentLocation}
        >
          <Text style={styles.actionButtonText}>📍 Mi ubicación</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={handleSaveLocation}
        >
          <Text style={styles.actionButtonText}>✅ Guardar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    padding: 20,
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
    marginBottom: 20,
    textAlign: 'center',
  },
  errorText: {
    marginTop: 10,
    fontSize: 14,
    color: '#FF6B6B',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 40,
    paddingBottom: 15,
    paddingHorizontal: 20,
    backgroundColor: CONFIG.COLORS.primary,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  headerButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  headerButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  mapContainer: {
    flex: 1,
    margin: 10,
    borderRadius: 10,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  webViewLoading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
  },
  webViewLoadingText: {
    marginTop: 10,
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
    textAlign: 'center',
  },
  infoContainer: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: CONFIG.COLORS.secondaryText,
    marginBottom: 10,
  },
  mapProvider: {
    fontSize: 14,
    color: CONFIG.COLORS.gray,
    marginBottom: 10,
  },
  coordsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  coordText: {
    fontSize: 14,
    color: CONFIG.COLORS.secondaryText,
  },
  coordLabel: {
    fontWeight: 'bold',
  },
  actionContainer: {
    flexDirection: 'row',
    padding: 20,
    backgroundColor: '#FFFFFF',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    padding: 16,
    backgroundColor: CONFIG.COLORS.primary,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  centerMarker: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -20 }, { translateY: -40 }], // Centrar el pin
    alignItems: 'center',
    zIndex: 1, // Asegurar que esté por encima del mapa
  },
  markerPin: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: CONFIG.COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  markerDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    elevation: 2,
  },
  markerTextContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  markerText: {
    fontSize: 12,
    color: CONFIG.COLORS.secondaryText,
    textAlign: 'center',
    fontWeight: '600',
  },
  gestureBlocker: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent', // Transparente para permitir gestos
    zIndex: 10, // Asegurar que esté por encima de todo
  },
});

export default GpsMapScreen; 