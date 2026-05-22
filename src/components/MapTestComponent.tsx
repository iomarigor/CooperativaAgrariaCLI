import React, { useState } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { CONFIG } from '../config';

const MapTestComponent: React.FC = () => {
  const [isMapReady, setIsMapReady] = useState(false);

  // Ubicación por defecto (Lima, Perú)
  const defaultRegion = {
    latitude: -12.0464,
    longitude: -77.0428,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  };

  const handleMapReady = () => {
    console.log('🗺️ Mapa listo');
    setIsMapReady(true);
  };

  const mapBackend = Platform.OS === 'ios' ? 'Apple MapKit' : 'Google Maps';

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🧪 Prueba del mapa</Text>
      
      {/* Información del proveedor */}
      <View style={styles.infoContainer}>
        <Text style={styles.infoText}>
          <Text style={styles.infoLabel}>Proveedor:</Text> {mapBackend}
        </Text>
        <Text style={styles.infoText}>
          <Text style={styles.infoLabel}>Nota:</Text> En Android hace falta API key de Maps en el manifiesto.
        </Text>
        <Text style={styles.statusText}>
          <Text style={styles.statusLabel}>Estado:</Text> {' '}
          {isMapReady ? '✅ Mapa listo' : '⏳ Cargando mapa...'}
        </Text>
      </View>

      {/* Mapa */}
      <View style={styles.mapContainer}>
        <MapView
          style={styles.map}
          initialRegion={defaultRegion}
          mapType="standard"
          provider={PROVIDER_DEFAULT}
          onMapReady={handleMapReady}
          loadingEnabled={true}
          loadingIndicatorColor={CONFIG.COLORS.primary}
          loadingBackgroundColor="#F5F5F5"
          showsUserLocation={false}
          showsMyLocationButton={false}
          showsCompass={true}
          showsScale={true}
          pitchEnabled={false}
          rotateEnabled={false}
          scrollEnabled={true}
          zoomEnabled={true}
        >
          {/* Marcador de prueba */}
          <Marker
            coordinate={defaultRegion}
            title="Ubicación de prueba"
            description="Lima, Perú"
            pinColor="red"
          />
        </MapView>
      </View>

      {/* Instrucciones */}
      <View style={styles.instructionsContainer}>
        <Text style={styles.instructionsTitle}>📋 Instrucciones:</Text>
        <Text style={styles.instructionsText}>
          1. Verifica que el mapa aparezca correctamente (no en negro)
        </Text>
        <Text style={styles.instructionsText}>
          2. Confirma que puedes hacer zoom y desplazarte
        </Text>
        <Text style={styles.instructionsText}>
          3. Observa el marcador rojo en Lima
        </Text>
        <Text style={styles.instructionsText}>
          4. Si todo funciona bien, las pantallas con mapa deberían funcionar correctamente
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    padding: 20,
    color: CONFIG.COLORS.primary,
  },
  infoContainer: {
    backgroundColor: '#FFFFFF',
    margin: 10,
    padding: 15,
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  infoText: {
    fontSize: 14,
    marginBottom: 5,
    color: CONFIG.COLORS.secondaryText,
  },
  infoLabel: {
    fontWeight: 'bold',
    color: CONFIG.COLORS.primary,
  },
  statusText: {
    fontSize: 14,
    marginBottom: 5,
    color: CONFIG.COLORS.secondaryText,
  },
  statusLabel: {
    fontWeight: 'bold',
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
  instructionsContainer: {
    backgroundColor: '#FFFFFF',
    margin: 10,
    padding: 15,
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: CONFIG.COLORS.primary,
    marginBottom: 10,
  },
  instructionsText: {
    fontSize: 14,
    color: CONFIG.COLORS.secondaryText,
    marginBottom: 5,
    paddingLeft: 10,
  },
});

export default MapTestComponent; 