import { apiStream } from './client.js';

export const streamChat = (body, signal, onEvent) =>
  apiStream('/api/chat/stream', { body, signal, onEvent });