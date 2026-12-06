import { apiFetch } from './client.js';

export const listDocuments = (signal) => apiFetch('/api/documents', { signal });

export function uploadDocument(file) {
  const form = new FormData();
  form.append('file', file); // the server expects exactly this field name
  return apiFetch('/api/documents', { method: 'POST', body: form });
}

export const deleteDocument = (id) => apiFetch(`/api/documents/${id}`, { method: 'DELETE' });