import React, { useState, useEffect, useRef, useCallback } from 'react';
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
import MapView, {
  Marker,
  Polyline,
  Polygon,
  Region,
  PROVIDER_DEFAULT,
  type MapPressEvent,
} from 'react-native-maps';
import Geolocation, {
  type GeolocationOptions,
  type GeolocationResponse,
} from '@react-native-community/geolocation';
import { CONFIG } from '../../../../config';
import { PolyPoint, parsePoly, serializePoly } from './polyFormat';

/** Entre capturas: cada lectura puede tardar varios segundos mientras converge el GPS. */
const TRACK_INTERVAL_MS = 12000;

const GEO_WATCH_OPTIONS: GeolocationOptions = {
  enableHighAccuracy: true,
  maximumAge: 0,
  distanceFilter: 0,
  interval: 1000,
  fastestInterval: 500,
};

/** Solo para centrar el mapa al abrir: no bloquea la UI (el mapa ya está visible). */
const MAP_CENTER_TIMEOUT_MS = 9000;

/** Cada vértice del polígono: priorizar precisión (menor radio de error). */
const GPS_VERTEX = {
  maxWaitMs: 16000,
  minSamplesWaitMs: 2000,
  targetAccuracyM: 12,
} as const;

function accuracyMeters(c: GeolocationResponse['coords']): number {
  const a = c.accuracy;
  if (a == null || Number.isNaN(a) || a <= 0) {
    return Number.POSITIVE_INFINITY;
  }
  return a;
}

function pickBetterReading(
  prev: GeolocationResponse | null,
  next: GeolocationResponse
): GeolocationResponse {
  if (!prev) return next;
  return accuracyMeters(next.coords) < accuracyMeters(prev.coords) ? next : prev;
}

/**
 * Varios segundos de observación: el primer fix suele ser impreciso (red o GPS frío);
 * nos quedamos con el de menor `accuracy` hasta alcanzar objetivo o agotar tiempo.
 */
function obtainBestPosition(params: {
  maxWaitMs: number;
  minSamplesWaitMs: number;
  targetAccuracyM: number;
}): Promise<GeolocationResponse> {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    let best: GeolocationResponse | null = null;
    let watchId: number | undefined;
    let pollId: ReturnType<typeof setInterval> | undefined;

    const cleanup = () => {
      if (watchId !== undefined) {
        Geolocation.clearWatch(watchId);
        watchId = undefined;
      }
      if (pollId !== undefined) {
        clearInterval(pollId);
        pollId = undefined;
      }
    };

    const evaluate = () => {
      const elapsed = Date.now() - start;
      if (!best) {
        if (elapsed >= params.maxWaitMs) {
          cleanup();
          reject(new Error('Sin lectura de ubicación en el tiempo máximo.'));
        }
        return;
      }
      const acc = accuracyMeters(best.coords);
      const goodEnough =
        acc <= params.targetAccuracyM && elapsed >= params.minSamplesWaitMs;
      const outOfTime = elapsed >= params.maxWaitMs;
      if (goodEnough || outOfTime) {
        cleanup();
        resolve(best);
      }
    };

    watchId = Geolocation.watchPosition(
      (pos) => {
        best = pickBetterReading(best, pos);
      },
      (err) => {
        if (best) {
          cleanup();
          resolve(best);
        } else {
          cleanup();
          reject(err);
        }
      },
      GEO_WATCH_OPTIONS
    );

    pollId = setInterval(evaluate, 250);
  });
}

function getCurrentPositionFallback(): Promise<GeolocationResponse> {
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 20000,
      maximumAge: 0,
    });
  });
}

function getMapCenterPositionQuick(): Promise<GeolocationResponse> {
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: MAP_CENTER_TIMEOUT_MS,
      maximumAge: 0,
    });
  });
}

function regionFromInitialPoly(initialValue?: string): Region | null {
  if (!initialValue?.trim()) return null;
  const parsed = parsePoly(initialValue);
  if (parsed.length >= 3) {
    return {
      latitude: parsed[0].latitude,
      longitude: parsed[0].longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };
  }
  return null;
}

const DEFAULT_REGION: Region = {
  latitude: -12.0464,
  longitude: -77.0428,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

type CaptureMode = 'none' | 'choosing' | 'manual' | 'gps';

type MapVertex = PolyPoint & { clientKey: string };

export interface PolyMapEditorProps {
  initialValue?: string;
  /** Guardar polígono cerrado (serializado). */
  onComplete: (serialized: string) => void;
  /** Cerrar sin guardar o tras guardar (según quien llame). */
  onDismiss: () => void;
}

/**
 * Editor de polígono reutilizable: pantalla completa (navigator) o dentro de un Modal.
 */
export const PolyMapEditor: React.FC<PolyMapEditorProps> = ({
  initialValue,
  onComplete,
  onDismiss,
}) => {
  const [hasLocationPermission, setHasLocationPermission] = useState(false);
  const [region, setRegion] = useState<Region>(
    () => regionFromInitialPoly(initialValue) ?? DEFAULT_REGION
  );
  const [vertices, setVertices] = useState<MapVertex[]>([]);
  const [captureMode, setCaptureMode] = useState<CaptureMode>('none');
  const [isTracking, setIsTracking] = useState(false);
  const [isPolygonClosed, setIsPolygonClosed] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [gpsRefining, setGpsRefining] = useState(false);
  /** Marcador seleccionado: acciones fuera del Callout (Android no entrega bien los toques dentro). */
  const [selectedVertexIndex, setSelectedVertexIndex] = useState<number | null>(null);

  const mapRef = useRef<MapView | null>(null);
  const verticesRef = useRef<MapVertex[]>([]);
  const trackingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const acquisitionLockRef = useRef(false);
  const initialRegionForMap = useRef<Region | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const fitDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastRegionAnimateKey = useRef<string | null>(null);
  const vertexSeqRef = useRef(0);
  const markerFingerBlockMapPressRef = useRef(false);

  const newVertex = useCallback(
    (latitude: number, longitude: number, altitude = 0): MapVertex => {
      vertexSeqRef.current += 1;
      return {
        latitude,
        longitude,
        altitude,
        clientKey: `vertex-${vertexSeqRef.current}`,
      };
    },
    []
  );

  useEffect(() => {
    verticesRef.current = vertices;
  }, [vertices]);

  useEffect(() => {
    if (
      selectedVertexIndex !== null &&
      (selectedVertexIndex < 0 || selectedVertexIndex >= vertices.length)
    ) {
      setSelectedVertexIndex(null);
    }
  }, [vertices.length, selectedVertexIndex]);

  const clearTrackingInterval = () => {
    if (trackingIntervalRef.current) {
      clearInterval(trackingIntervalRef.current);
      trackingIntervalRef.current = null;
    }
  };

  useEffect(() => {
    const init = async () => {
      if (Platform.OS === 'android') {
        Geolocation.setRNConfiguration({
          skipPermissionRequests: true,
          authorizationLevel: 'whenInUse',
          enableBackgroundLocationUpdates: false,
          locationProvider: 'auto',
        });
      }
      await checkLocationPermission();
    };
    init();
    return () => {
      clearTrackingInterval();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- init único al montar (Geolocation + permisos)

  const fitMapToPoints = useCallback((coords: PolyPoint[]) => {
    if (coords.length === 0 || !mapRef.current || !mapReady) return;
    const mapped = coords.map((p) => ({
      latitude: p.latitude,
      longitude: p.longitude,
    }));
    try {
      mapRef.current.fitToCoordinates(mapped, {
        edgePadding: { top: 80, right: 40, bottom: 200, left: 40 },
        animated: true,
      });
    } catch (e) {
      console.warn('fitToCoordinates:', e);
    }
  }, [mapReady]);

  useEffect(() => {
    if (!mapReady || vertices.length === 0 || captureMode === 'manual') return;
    if (fitDebounceRef.current) clearTimeout(fitDebounceRef.current);
    fitDebounceRef.current = setTimeout(() => {
      fitDebounceRef.current = null;
      fitMapToPoints(vertices);
    }, 320);
    return () => {
      if (fitDebounceRef.current) clearTimeout(fitDebounceRef.current);
    };
  }, [vertices, mapReady, fitMapToPoints, captureMode]);

  useEffect(() => {
    if (!region || !mapRef.current || !mapReady) return;
    const key = `${region.latitude.toFixed(7)},${region.longitude.toFixed(7)},${region.latitudeDelta.toFixed(7)}`;
    if (lastRegionAnimateKey.current === key) return;

    if (lastRegionAnimateKey.current === null) {
      lastRegionAnimateKey.current = key;
      const init = initialRegionForMap.current;
      const initKey = init
        ? `${init.latitude.toFixed(7)},${init.longitude.toFixed(7)},${init.latitudeDelta.toFixed(7)}`
        : '';
      if (initKey && initKey !== key) {
        try {
          mapRef.current.animateToRegion(region, 450);
        } catch (e) {
          console.warn('animateToRegion:', e);
        }
      }
      return;
    }

    lastRegionAnimateKey.current = key;
    try {
      mapRef.current.animateToRegion(region, 450);
    } catch (e) {
      console.warn('animateToRegion:', e);
    }
  }, [region, mapReady]);

  const applyFallbackRegion = useCallback((message: string) => {
    setRegion(DEFAULT_REGION);
    setLocationError(message);
  }, []);

  const requestLocationPermission = async (): Promise<boolean> => {
    if (Platform.OS !== 'android') {
      setHasLocationPermission(true);
      return true;
    }
    try {
      const fineOk = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
      );
      const coarseOk = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION
      );
      if (fineOk || coarseOk) {
        setHasLocationPermission(true);
        return true;
      }

      const granted = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
      ]);
      const fine =
        granted[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];
      const coarse =
        granted[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION];
      const ok =
        fine === PermissionsAndroid.RESULTS.GRANTED ||
        coarse === PermissionsAndroid.RESULTS.GRANTED;

      if (ok) {
        setHasLocationPermission(true);
        setLocationError(null);
        return true;
      }

      setHasLocationPermission(false);
      const neverAsk =
        fine === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN ||
        coarse === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN;
      applyFallbackRegion(
        neverAsk
          ? 'Ubicación bloqueada. Conceda el permiso en Ajustes de la aplicación.'
          : 'Permisos de ubicación denegados. Puede reintentar o abrir Ajustes.'
      );
      return false;
    } catch (err) {
      console.warn('Error checking permissions:', err);
      setHasLocationPermission(false);
      applyFallbackRegion('Error al solicitar permisos de ubicación.');
      return false;
    }
  };

  const checkLocationPermission = async () => {
    await requestLocationPermission();
  };

  const handleRetryPermission = async () => {
    setLocationError(null);
    await requestLocationPermission();
  };

  useEffect(() => {
    if (!hasLocationPermission) return;

    if (initialValue && initialValue.trim()) {
      const parsed: PolyPoint[] = parsePoly(initialValue);
      if (parsed.length >= 3) {
        setVertices(
          parsed.map((p) => newVertex(p.latitude, p.longitude, p.altitude))
        );
        setIsPolygonClosed(true);
        setRegion({
          latitude: parsed[0].latitude,
          longitude: parsed[0].longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });
        return;
      }
    }

    let cancelled = false;
    (async () => {
      try {
        const position = await getMapCenterPositionQuick();
        if (cancelled) return;
        setRegion({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          latitudeDelta: 0.008,
          longitudeDelta: 0.008,
        });
        setLocationError(null);
      } catch {
        if (!cancelled) {
          setLocationError(
            'Ubicación lenta o no disponible: mapa en vista por defecto. Puede mover el mapa o reintentar más tarde.'
          );
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hasLocationPermission, initialValue, newVertex]);

  const appendPosition = useCallback(async () => {
    if (!hasLocationPermission || acquisitionLockRef.current) return;
    acquisitionLockRef.current = true;
    setGpsRefining(true);
    try {
      let position: GeolocationResponse;
      try {
        position = await obtainBestPosition(GPS_VERTEX);
      } catch (e) {
        console.warn('watchPosition / precisión:', e);
        position = await getCurrentPositionFallback();
      }

      const acc = position.coords.accuracy;
      const next = newVertex(
        position.coords.latitude,
        position.coords.longitude,
        position.coords.altitude ?? 0
      );
      setVertices((prev) => [...prev, next]);

      if (acc != null && acc > 0 && acc > 25) {
        setLocationError(
          `Punto con precisión ~${Math.round(acc)} m. Si se aleja del lugar real, espere unos segundos a cielo abierto o desactive el ahorro de batería para esta app.`
        );
      } else {
        setLocationError(null);
      }
    } catch (err) {
      console.warn('Error capturando punto:', err);
      setLocationError('No se pudo obtener una posición fiable en este intervalo.');
    } finally {
      acquisitionLockRef.current = false;
      setGpsRefining(false);
    }
  }, [hasLocationPermission, newVertex]);

  const handlePressIniciar = () => {
    if (isPolygonClosed) {
      setIsPolygonClosed(false);
      setVertices([]);
    }
    setSelectedVertexIndex(null);
    setCaptureMode('choosing');
  };

  const handleBackFromChoosing = () => {
    setSelectedVertexIndex(null);
    setCaptureMode('none');
  };

  const handleChooseManual = () => {
    if (isPolygonClosed) {
      setIsPolygonClosed(false);
      setVertices([]);
    }
    setSelectedVertexIndex(null);
    setCaptureMode('manual');
  };

  const handleChooseGps = () => {
    if (!hasLocationPermission) {
      Alert.alert(
        'Permisos necesarios',
        'Active el permiso de ubicación para el seguimiento por GPS.',
        [{ text: 'OK' }, { text: 'Configuración', onPress: () => Linking.openSettings() }]
      );
      return;
    }
    if (isPolygonClosed) {
      setIsPolygonClosed(false);
      setVertices([]);
    }
    setSelectedVertexIndex(null);
    setCaptureMode('gps');
    setIsTracking(true);
    appendPosition().catch((e) => console.warn('appendPosition:', e));
    clearTrackingInterval();
    trackingIntervalRef.current = setInterval(() => {
      appendPosition().catch((e) => console.warn('appendPosition:', e));
    }, TRACK_INTERVAL_MS);
  };

  const handleExitManual = () => {
    setSelectedVertexIndex(null);
    setCaptureMode('none');
  };

  const handleFinishPolygon = () => {
    const current = verticesRef.current;
    if (current.length < 3) {
      Alert.alert(
        'Polígono incompleto',
        'Se necesitan al menos 3 puntos para cerrar el polígono.'
      );
      return;
    }
    clearTrackingInterval();
    setIsTracking(false);
    setIsPolygonClosed(true);
    setCaptureMode('none');
    setSelectedVertexIndex(null);
  };

  const handleMapPress = (e: MapPressEvent) => {
    if (isPolygonClosed) return;
    const { action, coordinate: c } = e.nativeEvent;
    if (action === 'marker-press') return;

    if (captureMode === 'manual') {
      if (markerFingerBlockMapPressRef.current) return;
      setSelectedVertexIndex(null);
      setVertices((prev) => [...prev, newVertex(c.latitude, c.longitude, 0)]);
      return;
    }

    setSelectedVertexIndex(null);
  };

  /** Quita el vértice en esa posición del orden p1-p2-p3 → la polilínea queda p1-p3. */
  const removeVertexAtIndex = useCallback((index: number) => {
    if (isPolygonClosed) return;
    setVertices((prev) => prev.filter((_, i) => i !== index));
    setSelectedVertexIndex(null);
  }, [isPolygonClosed]);

  const doDismiss = () => {
    clearTrackingInterval();
    onDismiss();
  };

  const handleSave = () => {
    if (!isPolygonClosed || vertices.length < 3) {
      Alert.alert(
        'Polígono no listo',
        'Cierre el polígono con al menos 3 puntos antes de guardar.'
      );
      return;
    }
    onComplete(serializePoly(vertices));
  };

  const handleCancel = () => {
    const busy =
      isTracking || captureMode === 'manual' || captureMode === 'choosing';
    if (busy) {
      Alert.alert(
        'Edición en curso',
        '¿Salir sin guardar?',
        [
          { text: 'Continuar editando', style: 'cancel' },
          {
            text: 'Salir',
            style: 'destructive',
            onPress: () => doDismiss(),
          },
        ]
      );
      return;
    }
    doDismiss();
  };

  const handleReset = () => {
    Alert.alert(
      'Reiniciar',
      '¿Borrar el polígono actual y empezar de nuevo?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Sí',
          onPress: () => {
            clearTrackingInterval();
            setIsTracking(false);
            setIsPolygonClosed(false);
            setVertices([]);
            setCaptureMode('none');
            setSelectedVertexIndex(null);
          },
        },
      ]
    );
  };

  const lineCoords = vertices.map((p) => ({
    latitude: p.latitude,
    longitude: p.longitude,
  }));

  const polygonCoords =
    isPolygonClosed && vertices.length >= 3
      ? [...lineCoords, lineCoords[0]]
      : [];

  const panelHint =
    captureMode === 'manual'
      ? 'Toque el mapa para añadir un vértice. Pulse un marcador y use la barra superior del mapa para eliminar. El trazo une el punto anterior con el siguiente.'
      : captureMode === 'gps'
        ? `Cada ${TRACK_INTERVAL_MS / 1000} s se registra un punto por GPS. Pulse un marcador y use la barra del mapa para eliminar un vértice. Finalizar para cerrar (mín. 3 puntos).`
        : captureMode === 'choosing'
          ? 'Elija cómo quiere registrar los vértices del polígono.'
          : `Pulse Iniciar y elija: puntos en el mapa o seguimiento GPS cada ${TRACK_INTERVAL_MS / 1000} s. Mínimo 3 puntos para cerrar.`;

  if (initialRegionForMap.current === null) {
    initialRegionForMap.current = region;
  }
  const mapInitialRegion = initialRegionForMap.current;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} onPress={handleCancel}>
          <Text style={styles.headerButtonText}>Cancelar</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Polígono (Terreno)</Text>
        <TouchableOpacity style={styles.headerButton} onPress={handleSave}>
          <Text style={styles.headerButtonText}>Guardar</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.mapContainer}>
        <MapView
          ref={(r) => {
            mapRef.current = r;
          }}
          style={styles.map}
          initialRegion={mapInitialRegion}
          mapType="standard"
          provider={PROVIDER_DEFAULT}
          showsUserLocation={hasLocationPermission && mapReady}
          showsMyLocationButton={false}
          showsCompass
          showsScale
          loadingEnabled={false}
          scrollEnabled
          zoomEnabled
          rotateEnabled
          pitchEnabled
          onPress={handleMapPress}
          onMapReady={() => setMapReady(true)}
        >
          {vertices.map((v, index) => (
            <Marker
              key={v.clientKey}
              coordinate={{ latitude: v.latitude, longitude: v.longitude }}
              anchor={{ x: 0.5, y: 0.5 }}
              stopPropagation={Platform.OS === 'ios'}
              onPress={() => {
                markerFingerBlockMapPressRef.current = true;
                if (!isPolygonClosed) {
                  setSelectedVertexIndex(index);
                }
                setTimeout(() => {
                  markerFingerBlockMapPressRef.current = false;
                }, 400);
              }}
              tracksViewChanges={!isPolygonClosed}
            >
              <View
                style={[
                  styles.markerDot,
                  selectedVertexIndex === index && styles.markerDotSelected,
                ]}
              />
            </Marker>
          ))}

          {lineCoords.length >= 2 && !isPolygonClosed && (
            <Polyline
              coordinates={lineCoords}
              strokeColor={CONFIG.COLORS.primary}
              strokeWidth={3}
            />
          )}

          {isPolygonClosed && polygonCoords.length >= 4 && (
            <Polygon
              coordinates={polygonCoords}
              strokeColor={CONFIG.COLORS.primary}
              fillColor="rgba(46, 125, 50, 0.25)"
              strokeWidth={2}
              tappable={false}
              geodesic
            />
          )}
        </MapView>

        {selectedVertexIndex !== null &&
        !isPolygonClosed &&
        selectedVertexIndex < vertices.length ? (
          <View style={styles.vertexActionOverlay} pointerEvents="box-none">
            <View style={styles.vertexActionCard}>
              <Text style={styles.vertexActionTitle}>
                Punto {selectedVertexIndex + 1}
              </Text>
              <View style={styles.vertexActionButtons}>
                <TouchableOpacity
                  style={styles.vertexActionCloseBtn}
                  onPress={() => setSelectedVertexIndex(null)}
                  accessibilityLabel="Cerrar"
                  accessibilityRole="button"
                >
                  <Text style={styles.vertexActionCloseText}>Cerrar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.vertexActionDeleteBtn}
                  onPress={() => removeVertexAtIndex(selectedVertexIndex)}
                  accessibilityLabel={`Eliminar punto ${selectedVertexIndex + 1}`}
                  accessibilityRole="button"
                >
                  <Text style={styles.vertexActionDeleteText}>🗑 Eliminar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : null}
      </View>

      <View style={styles.panel}>
        <Text style={styles.hint}>{panelHint}</Text>
        {gpsRefining ? (
          <View style={styles.refiningRow}>
            <ActivityIndicator size="small" color={CONFIG.COLORS.primary} />
            <Text style={styles.refiningText}>Afinando posición GPS…</Text>
          </View>
        ) : null}
        {locationError ? <Text style={styles.errorBanner}>{locationError}</Text> : null}

        {!hasLocationPermission && Platform.OS === 'android' && (
          <View style={styles.permissionRow}>
            <TouchableOpacity style={styles.permissionBtn} onPress={handleRetryPermission}>
              <Text style={styles.permissionBtnText}>Solicitar permiso otra vez</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.permissionBtn, styles.permissionBtnOutline]}
              onPress={() => Linking.openSettings()}
            >
              <Text style={styles.permissionBtnTextDark}>Abrir Ajustes</Text>
            </TouchableOpacity>
          </View>
        )}

        <Text style={styles.stats}>
          Puntos: {vertices.length}
          {captureMode === 'manual' ? ' · Puntos en mapa' : ''}
          {captureMode === 'gps' || isTracking ? ' · Seguimiento GPS' : ''}
          {isPolygonClosed ? ' · Polígono cerrado' : ''}
        </Text>

        {captureMode === 'choosing' ? (
          <>
            <View style={styles.row}>
              <TouchableOpacity style={styles.mainBtn} onPress={handleChooseManual}>
                <Text style={styles.mainBtnText}>Ingresar puntos</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.mainBtn, styles.mainBtnSecondary]}
                onPress={handleChooseGps}
              >
                <Text style={styles.mainBtnTextDark}>Iniciar seguimiento</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.backLink} onPress={handleBackFromChoosing}>
              <Text style={styles.backLinkText}>Atrás</Text>
            </TouchableOpacity>
          </>
        ) : null}

        {captureMode === 'manual' ? (
          <View style={styles.row}>
            <TouchableOpacity
              style={[styles.mainBtn, styles.mainBtnSecondary]}
              onPress={handleExitManual}
            >
              <Text style={styles.mainBtnTextDark}>Volver</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.mainBtn} onPress={handleFinishPolygon}>
              <Text style={styles.mainBtnText}>Finalizar</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {captureMode === 'gps' && isTracking ? (
          <TouchableOpacity style={styles.mainBtn} onPress={handleFinishPolygon}>
            <Text style={styles.mainBtnText}>Finalizar seguimiento</Text>
          </TouchableOpacity>
        ) : null}

        {captureMode === 'none' && !isPolygonClosed ? (
          <View style={styles.row}>
            <TouchableOpacity
              style={[styles.mainBtn, isTracking && styles.mainBtnDisabled]}
              onPress={handlePressIniciar}
              disabled={isTracking}
            >
              <Text style={styles.mainBtnText}>Iniciar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.mainBtn,
                styles.mainBtnSecondary,
                (!isTracking || captureMode !== 'none') && styles.mainBtnDisabled,
              ]}
              disabled
            >
              <Text style={styles.mainBtnTextDark}>Finalizar seguimiento</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {(vertices.length > 0 || isPolygonClosed) && (
          <TouchableOpacity style={styles.linkBtn} onPress={handleReset}>
            <Text style={styles.linkBtnText}>Reiniciar polígono</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 44,
    paddingBottom: 12,
    paddingHorizontal: 12,
    backgroundColor: CONFIG.COLORS.primary,
  },
  headerButton: {
    paddingVertical: 8,
    paddingHorizontal: 8,
    minWidth: 72,
  },
  headerButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  mapContainer: {
    flex: 1,
    marginHorizontal: 10,
    marginTop: 8,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  panel: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  hint: {
    fontSize: 13,
    color: CONFIG.COLORS.gray,
    marginBottom: 8,
  },
  refiningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  refiningText: {
    fontSize: 13,
    color: CONFIG.COLORS.secondaryText,
  },
  permissionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  permissionBtn: {
    flex: 1,
    backgroundColor: CONFIG.COLORS.primary,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  permissionBtnOutline: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: CONFIG.COLORS.primary,
  },
  permissionBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  permissionBtnTextDark: {
    color: CONFIG.COLORS.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  stats: {
    fontSize: 14,
    fontWeight: '600',
    color: CONFIG.COLORS.secondaryText,
    marginBottom: 12,
  },
  errorBanner: {
    fontSize: 13,
    color: '#C62828',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  mainBtn: {
    flex: 1,
    backgroundColor: CONFIG.COLORS.primary,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  mainBtnSecondary: {
    backgroundColor: '#E8F5E9',
    borderWidth: 1,
    borderColor: CONFIG.COLORS.primary,
  },
  mainBtnDisabled: {
    opacity: 0.45,
  },
  mainBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  mainBtnTextDark: {
    color: CONFIG.COLORS.primary,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  linkBtn: {
    marginTop: 12,
    alignItems: 'center',
  },
  linkBtnText: {
    color: '#D32F2F',
    fontSize: 14,
    fontWeight: '600',
  },
  markerDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: CONFIG.COLORS.primary,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  markerDotSelected: {
    borderColor: '#FFEB3B',
    borderWidth: 3,
  },
  vertexActionOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingTop: 10,
  },
  vertexActionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    minWidth: 260,
    maxWidth: '92%',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  vertexActionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#212121',
    textAlign: 'center',
    marginBottom: 10,
  },
  vertexActionButtons: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
  },
  vertexActionCloseBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#BDBDBD',
  },
  vertexActionCloseText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#424242',
  },
  vertexActionDeleteBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#FFEBEE',
    borderWidth: 1,
    borderColor: '#E57373',
  },
  vertexActionDeleteText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#C62828',
  },
  backLink: {
    marginTop: 10,
    alignItems: 'center',
  },
  backLinkText: {
    fontSize: 15,
    fontWeight: '600',
    color: CONFIG.COLORS.primary,
  },
});
