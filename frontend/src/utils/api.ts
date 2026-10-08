const defaultApiUrl = import.meta.env.PROD ? 'https://aiquest7.onrender.com' : 'http://localhost:5001';
export const API_URL = (import.meta.env.VITE_API_URL || defaultApiUrl).replace(/\/+$/, '');
export const WS_URL = API_URL.replace(/^http/, 'ws');