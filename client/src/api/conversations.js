import { apiFetch } from './client.js';

export const listConversations = () => apiFetch('/api/conversations');
export const listMessages = (id) => apiFetch(`/api/conversations/${id}/messages`);
export const renameConversation = (id, title) =>
  apiFetch(`/api/conversations/${id}`, { method: 'PATCH', body: { title } });
export const deleteConversation = (id) => apiFetch(`/api/conversations/${id}`, { method: 'DELETE' });