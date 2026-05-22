export const CONFIG = {
  // API Configuration
  API: {
    BASE_URL: 'https://www.demo.com',
    ENDPOINTS: {
      LOGIN: '/auth/login',
      USER_PROFILE: '/user/profile',
      MODULES: '/modules',
      AGRONOMIC_MONITOR: '/agronomic-monitor',
      CREDIT_MONITOR: '/credit-monitor',
      PARTNERS: '/partners',
      WORKSHOPS: '/workshops',
      ASSISTANCE: '/assistance'
    }
  },

  // Authentication - Credenciales hardcodeadas
  AUTH: {
    DEFAULT_USERNAME: 'user',
    DEFAULT_PASSWORD: '123123123'
  },

  // Theme Colors
  COLORS: {
    primary: '#79af63',
    titleText: '#fff',
    secondaryText: '#000',
    primaryBackground: '#fff',
    secondaryBackground: '#dbdbdb',
    primaryIcon: '#fff',
    secondaryIcon: '#fff',
    // Colores adicionales para la app
    success: '#4CAF50',
    error: '#F44336',
    warning: '#FF9800',
    info: '#2196F3',
    gray: '#9E9E9E',
    lightGray: '#F5F5F5',
    darkGray: '#424242'
  },

  // App Settings
  APP: {
    SPLASH_DURATION: 800, // 3 segundos
    SESSION_TIMEOUT: 30 * 60 * 1000, // 30 minutos
    RETRY_ATTEMPTS: 3
  },

  // Storage Keys
  STORAGE_KEYS: {
    USER_SESSION: '@cooperativa_user_session',
    USER_PREFERENCES: '@cooperativa_user_preferences',
    APP_CONFIG: '@cooperativa_app_config',
    OFFLINE_DATA: '@cooperativa_offline_data'
  }
};

export type ConfigType = typeof CONFIG; 