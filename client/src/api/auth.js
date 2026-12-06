import { apiFetch } from './client.js';

export const register = (body) => apiFetch('/api/auth/register', { method: 'POST', body });
export const login = (body) => apiFetch('/api/auth/login', { method: 'POST', body });
export const getMe = () => apiFetch('/api/auth/me');