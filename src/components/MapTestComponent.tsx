import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import MapView, { Marker, UrlTile, PROVIDER_DEFAULT } from 'react-native-maps';
import { CONFIG } from '../config';
import { getMapProvider, DEFAULT_MAP_PROVIDER } from '../config/mapProviders';

const MapTestComponent: React.FC = () => {
  const [isMapReady, setIsMapReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const mapProvider = getMapProvider(DEFAULT_MAP_PROVIDER);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🧪 Prueba del Mapa OpenStreetMap</Text>
      
      {/* Información del proveedor */}
      <View style={styles.infoContainer}>
        <Text style={styles.infoText}>
          <Text style={styles.infoLabel}>Proveedor:</Text> {mapProvider.name}
        </Text>
        <Text style={styles.infoText}>
          <Text style={styles.infoLabel}>URL:</Text> {mapProvider.urlTemplate}
        </Text>
        <Text style={styles.statusText}>
          <Text style={styles.statusLabel}>Estado:</Text> {' '}
          {isMapReady ? '✅ Mapa listo' : '⏳ Cargando mapa...'}
        </Text>
        {error && (
          <Text style={styles.errorText}>❌ {error}</Text>
        )}
      </View>

      {/* Mapa */}
      <View style={styles.mapContainer}>
        <MapView
          style={styles.map}
          initialRegion={defaultRegion}
          mapType="none" // Importante: usar "none" para tiles personalizados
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
          {/* Configurar tiles de OpenStreetMap */}
          <UrlTile
            urlTemplate={mapProvider.urlTemplate}
            maximumZ={19}
            minimumZ={1}
            flipY={false}
            zIndex={-1}
            shouldReplaceMapContent={true}
            tileSize={256}
            doubleTileSize={false}
            offlineMode={false}
            opacity={1.0}
          />
          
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
          4. Si todo funciona bien, el componente GPS debería funcionar correctamente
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
  errorText: {
    fontSize: 14,
    color: '#FF6B6B',
    marginTop: 5,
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