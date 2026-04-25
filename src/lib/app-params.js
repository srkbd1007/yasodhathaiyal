// src/lib/app-params.js - Private version for Yasodha Tailoring

const isNode = typeof window === 'undefined';
const windowObj = isNode ? { localStorage: new Map() } : window;
const storage = windowObj.localStorage;

// Keys for Yasodha Tailoring app
const STORAGE_KEYS = {
  ACCESS_TOKEN: 'yasodha_access_token',
  REFRESH_TOKEN: 'yasodha_refresh_token',
  USER_PREFERENCE: 'yasodha_user_pref',
  CUSTOMER_SESSION: 'yasodha_customer_session'
};

const getAppParamValue = (paramName, { defaultValue = undefined, removeFromUrl = false } = {}) => {
  if (isNode) {
    return defaultValue;
  }
  const storageKey = `yasodha_${paramName}`;
  const urlParams = new URLSearchParams(window.location.search);
  const searchParam = urlParams.get(paramName);
  
  if (removeFromUrl) {
    urlParams.delete(paramName);
    const newUrl = `${window.location.pathname}${urlParams.toString() ? `?${urlParams.toString()}` : ""}${window.location.hash}`;
    window.history.replaceState({}, document.title, newUrl);
  }
  
  if (searchParam) {
    storage.setItem(storageKey, searchParam);
    return searchParam;
  }
  
  if (defaultValue !== undefined) {
    storage.setItem(storageKey, defaultValue);
    return defaultValue;
  }
  
  const storedValue = storage.getItem(storageKey);
  if (storedValue) {
    return storedValue;
  }
  
  return null;
}

// Get environment variables (from your .env file)
const getEnvVariable = (key, defaultValue = null) => {
  // For Vite, environment variables are exposed via import.meta.env
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    return import.meta.env[key] || defaultValue;
  }
  return defaultValue;
};

export const getAppParams = () => {
  // Check for clear token request
  if (getAppParamValue("clear_access_token") === 'true') {
    storage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    storage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  }
  
  // Get stored tokens
  const storedToken = storage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
  const storedRefreshToken = storage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  
  return {
    // App identification
    appName: "Yasodha Tailoring",
    appVersion: "1.0.0",
    
    // Tokens (from storage or URL params)
    accessToken: getAppParamValue("access_token", { removeFromUrl: true }) || storedToken,
    refreshToken: storage.getItem(STORAGE_KEYS.REFRESH_TOKEN),
    
    // Supabase configuration (from .env)
    supabaseUrl: getEnvVariable('VITE_SUPABASE_URL'),
    supabaseAnonKey: getEnvVariable('VITE_SUPABASE_ANON_KEY'),
    
    // App settings
    fromUrl: getAppParamValue("from_url", { defaultValue: typeof window !== 'undefined' ? window.location.href : '/' }),
    
    // Feature flags
    enableOfflineMode: getAppParamValue("offline_mode", { defaultValue: 'false' }) === 'true',
    enableDebugMode: getAppParamValue("debug", { defaultValue: 'false' }) === 'true',
    
    // Shop specific
    shopName: "Yasodha Tailoring",
    currency: "₹",
    taxRate: 0,
  };
};

// Helper to save token
export const saveTokens = (accessToken, refreshToken = null) => {
  if (accessToken) {
    storage.setItem(STORAGE_KEYS.ACCESS_TOKEN, accessToken);
  }
  if (refreshToken) {
    storage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
  }
};

// Helper to clear tokens
export const clearTokens = () => {
  storage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
  storage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  storage.removeItem(STORAGE_KEYS.CUSTOMER_SESSION);
};

// Helper to save customer session
export const saveCustomerSession = (customerData) => {
  const session = {
    ...customerData,
    savedAt: new Date().toISOString(),
    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days
  };
  storage.setItem(STORAGE_KEYS.CUSTOMER_SESSION, JSON.stringify(session));
  return session;
};

// Helper to get customer session
export const getCustomerSession = () => {
  const session = storage.getItem(STORAGE_KEYS.CUSTOMER_SESSION);
  if (session) {
    const parsed = JSON.parse(session);
    if (parsed.expiresAt > Date.now()) {
      return parsed;
    }
    storage.removeItem(STORAGE_KEYS.CUSTOMER_SESSION);
  }
  return null;
};

// Helper to clear customer session
export const clearCustomerSession = () => {
  storage.removeItem(STORAGE_KEYS.CUSTOMER_SESSION);
};

// Main app params object
export const appParams = {
  ...getAppParams()
};

// Watch for changes (for debugging)
if (!isNode && appParams.enableDebugMode) {
  console.log('Yasodha Tailoring App Params:', appParams);
}

export default appParams;