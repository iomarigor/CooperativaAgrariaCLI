// Configuración de proveedores de mapas OpenStreetMap
export interface MapProvider {
  name: string;
  urlTemplate: string;
  attribution: string;
  maxZoom: number;
  description: string;
}

// Configuración alternativa simple para casos problemáticos
export const SIMPLE_MAP_PROVIDERS: { [key: string]: MapProvider } = {
  basic_osm: {
    name: 'OpenStreetMap Básico',
    urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '© OpenStreetMap contributors',
    maxZoom: 19,
    description: 'Configuración básica y confiable'
  },
  
  cartodb_simple: {
    name: 'CartoDB Simple',
    urlTemplate: 'https://cartodb-basemaps-a.global.ssl.fastly.net/light_all/{z}/{x}/{y}.png',
    attribution: '© OpenStreetMap contributors, © CartoDB',
    maxZoom: 18,
    description: 'Alternativa simple y rápida'
  }
};

export const MAP_PROVIDERS: { [key: string]: MapProvider } = {
  openstreetmap: {
    name: 'OpenStreetMap',
    urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '© OpenStreetMap contributors',
    maxZoom: 19,
    description: 'Mapa estándar de OpenStreetMap - Gratuito y sin restricciones'
  },
  
  openstreetmap_de: {
    name: 'OpenStreetMap DE',
    urlTemplate: 'https://tile.openstreetmap.de/{z}/{x}/{y}.png',
    attribution: '© OpenStreetMap contributors',
    maxZoom: 18,
    description: 'Servidor alemán de OpenStreetMap - Más rápido para Europa'
  },
  
  openstreetmap_fr: {
    name: 'OpenStreetMap FR',
    urlTemplate: 'https://tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png',
    attribution: '© OpenStreetMap contributors',
    maxZoom: 18,
    description: 'Servidor francés de OpenStreetMap'
  },
  
  cartodb_positron: {
    name: 'CartoDB Positron',
    urlTemplate: 'https://cartodb-basemaps-a.global.ssl.fastly.net/light_all/{z}/{x}/{y}.png',
    attribution: '© OpenStreetMap contributors, © CartoDB',
    maxZoom: 18,
    description: 'Mapa claro y minimalista - Ideal para aplicaciones'
  },
  
  cartodb_dark: {
    name: 'CartoDB Dark',
    urlTemplate: 'https://cartodb-basemaps-a.global.ssl.fastly.net/dark_all/{z}/{x}/{y}.png',
    attribution: '© OpenStreetMap contributors, © CartoDB',
    maxZoom: 18,
    description: 'Mapa oscuro - Perfecto para modo nocturno'
  },
  
  stamen_terrain: {
    name: 'Stamen Terrain',
    urlTemplate: 'https://tiles.stadiamaps.com/tiles/stamen_terrain/{z}/{x}/{y}.png',
    attribution: '© Stamen Design, © OpenStreetMap contributors',
    maxZoom: 16,
    description: 'Mapa con relieve y topografía - Ideal para hiking'
  },
  
  cyclemap: {
    name: 'OpenCycleMap',
    urlTemplate: 'https://tile.thunderforest.com/cycle/{z}/{x}/{y}.png?apikey=YOUR_API_KEY',
    attribution: '© OpenStreetMap contributors, © Thunderforest',
    maxZoom: 18,
    description: 'Mapa especializado en ciclismo - Requiere API key gratuita'
  },
  
  humanitarian: {
    name: 'Humanitarian OSM',
    urlTemplate: 'https://tile-a.openstreetmap.fr/hot/{z}/{x}/{y}.png',
    attribution: '© OpenStreetMap contributors, © Humanitarian OpenStreetMap Team',
    maxZoom: 17,
    description: 'Mapa humanitario con énfasis en infraestructura de emergencia'
  }
};

// Por defecto use Carto (CDN), no tile.openstreetmap.org: los voluntarios OSM bloquean muchas apps móviles (403).
// En la app usamos mapa nativo (Google/Apple); esto aplica si reintroducís UrlTile.
export const DEFAULT_MAP_PROVIDER = 'cartodb_positron';

// Función para obtener un proveedor específico
export const getMapProvider = (providerKey: string): MapProvider => {
  return MAP_PROVIDERS[providerKey] || MAP_PROVIDERS[DEFAULT_MAP_PROVIDER];
};

// Función para obtener lista de proveedores disponibles
export const getAvailableProviders = (): MapProvider[] => {
  return Object.values(MAP_PROVIDERS);
};

// Función para obtener configuración simple en caso de problemas
export const getSimpleMapProvider = (): MapProvider => {
  return SIMPLE_MAP_PROVIDERS.basic_osm;
}; 