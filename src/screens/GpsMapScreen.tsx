import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
  PermissionsAndroid,
  Linking,
} from 'react-native';
import MapView, { Marker, Region, PROVIDER_DEFAULT } from 'react-native-maps';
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
  const [region, setRegion] = useState<Region | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasLocationPermission, setHasLocationPermission] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    initializeLocation();
  }, []);

  useEffect(() => {
    if (!hasLocationPermission) {
      return;
    }

    if (initialValue) {
      try {
        const parsed = JSON.parse(initialValue);
        if (parsed.latitude && parsed.longitude) {
          const location = {
            latitude: parseFloat(parsed.latitude),
            longitude: parseFloat(parsed.longitude),
            altitude: parsed.altitude ? parseFloat(parsed.altitude) : 0,
          };
          setSelectedLocation(location);
          setRegion({
            latitude: location.latitude,
            longitude: location.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          });
          setLoading(false);
        } else {
          getCurrentLocation();
        }
      } catch (error) {
        console.log('Error parsing initial value:', error);
        getCurrentLocation();
      }
    } else {
      getCurrentLocation();
    }
  }, [initialValue, hasLocationPermission]);

  const initializeLocation = async () => {
    // Configurar Geolocation
    if (Platform.OS === 'android') {
      Geolocation.setRNConfiguration({
        skipPermissionRequests: false,
        authorizationLevel: 'whenInUse',
        enableBackgroundLocationUpdates: false,
      });
    }

    await checkLocationPermission();
  };

  const checkLocationPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        // Verificar si ya tenemos permisos
        const checkResult = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
        );
        
        if (checkResult === true) {
          setHasLocationPermission(true);
          return;
        }

        // Solicitar permisos
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Permisos de Ubicación',
            message: 'Esta aplicación necesita acceso a la ubicación para mostrar el mapa.',
            buttonNeutral: 'Preguntar después',
            buttonNegative: 'Cancelar',
            buttonPositive: 'Aceptar',
          }
        );
        
        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          setHasLocationPermission(true);
        } else {
          setHasLocationPermission(false);
          setLocationError('Permisos de ubicación denegados');
        }
      } catch (err) {
        console.warn('Error checking permissions:', err);
        setHasLocationPermission(false);
        setLocationError('Error al verificar permisos');
      }
    } else {
      setHasLocationPermission(true);
    }
  };

  const getCurrentLocation = () => {
    if (!hasLocationPermission) {
      Alert.alert(
        'Permisos necesarios',
        'Se requieren permisos de ubicación para acceder al GPS',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Configurar', onPress: () => Linking.openSettings() }
        ]
      );
      setLoading(false);
      return;
    }

    setLocationError(null);
    
    Geolocation.getCurrentPosition(
      (position) => {
        console.log('Ubicación obtenida:', position);
        const location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          altitude: position.coords.altitude || 0,
        };
        
        setCurrentLocation(location);
        setSelectedLocation(location);
        setRegion({
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });
        setLoading(false);
      },
      (error) => {
        console.log('Error getting location:', error);
        let errorMessage = 'No se pudo obtener la ubicación actual';
        
        switch (error.code) {
          case 1: // PERMISSION_DENIED
            errorMessage = 'Permisos de ubicación denegados';
            break;
          case 2: // POSITION_UNAVAILABLE
            errorMessage = 'Ubicación no disponible. Verifique que el GPS esté activado';
            break;
          case 3: // TIMEOUT
            errorMessage = 'Tiempo de espera agotado al obtener la ubicación';
            break;
          default:
            errorMessage = `Error de ubicación: ${error.message}`;
        }
        
        setLocationError(errorMessage);
        
        Alert.alert(
          'Error de ubicación',
          errorMessage + '\n\nSe usará una ubicación por defecto.',
          [
            { text: 'Reintentar', onPress: () => getCurrentLocation() },
            { text: 'Continuar', onPress: () => useDefaultLocation() }
          ]
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 60000,
      }
    );
  };

  const useDefaultLocation = () => {
    // Ubicación por defecto (Lima, Perú)
    const defaultLocation = {
      latitude: -12.0464,
      longitude: -77.0428,
      altitude: 0,
    };
    setSelectedLocation(defaultLocation);
    setRegion({
      latitude: defaultLocation.latitude,
      longitude: defaultLocation.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });
    setLoading(false);
  };

  const handleMapPress = (event: any) => {
    const { coordinate } = event.nativeEvent;
    const location = {
      latitude: coordinate.latitude,
      longitude: coordinate.longitude,
      altitude: 0,
    };
    setSelectedLocation(location);
  };

  const handleSaveLocation = () => {
    if (!selectedLocation) {
      Alert.alert('Error', 'Por favor seleccione una ubicación');
      return;
    }

    const locationString = JSON.stringify({
      latitude: selectedLocation.latitude.toFixed(6),
      longitude: selectedLocation.longitude.toFixed(6),
      altitude: selectedLocation.altitude.toFixed(2),
    });

    onLocationSelected(locationString);
    navigation.goBack();
  };

  const handleCancel = () => {
    navigation.goBack();
  };

  const handleCenterOnCurrentLocation = () => {
    if (currentLocation) {
      setSelectedLocation(currentLocation);
      setRegion({
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    } else {
      getCurrentLocation();
    }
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

      {/* Mapa nativo: Google Maps (Android) / MapKit (iOS); requiere API key en Android */}
      <View style={styles.mapContainer}>
        {region && (
          <MapView
            style={styles.map}
            region={region}
            onPress={handleMapPress}
            showsUserLocation={hasLocationPermission}
            showsMyLocationButton={false}
            showsCompass={true}
            showsScale={true}
            mapType="standard"
            provider={PROVIDER_DEFAULT}
            toolbarEnabled={false}
            loadingEnabled={true}
            loadingIndicatorColor={CONFIG.COLORS.primary}
            loadingBackgroundColor="#F5F5F5"
            onMapReady={() => console.log('Mapa listo')}
            onRegionChangeComplete={(newRegion) => {
              console.log('Region changed:', newRegion);
            }}
          >
            {selectedLocation && (
              <Marker
                coordinate={{
                  latitude: selectedLocation.latitude,
                  longitude: selectedLocation.longitude,
                }}
                title="Ubicación seleccionada"
                description={`Lat: ${selectedLocation.latitude.toFixed(6)}, Lng: ${selectedLocation.longitude.toFixed(6)}`}
                draggable={true}
                onDragEnd={(e) => {
                  setSelectedLocation({
                    latitude: e.nativeEvent.coordinate.latitude,
                    longitude: e.nativeEvent.coordinate.longitude,
                    altitude: selectedLocation.altitude,
                  });
                }}
              />
            )}
          </MapView>
        )}
      </View>

      {/* Información de coordenadas */}
      <View style={styles.infoContainer}>
        <Text style={styles.infoTitle}>📍 Coordenadas seleccionadas</Text>
        <Text style={styles.mapProvider}>
          Mapa: {Platform.OS === 'ios' ? 'Apple MapKit' : 'Google Maps'}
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
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    color: CONFIG.COLORS.secondaryText,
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
    flex: 1,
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
});

export default GpsMapScreen; 