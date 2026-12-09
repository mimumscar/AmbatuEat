// Expo inlines public variables. Never put a partner key or secret here.
export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/$/, '');
export const USE_API = Boolean(API_BASE_URL);
