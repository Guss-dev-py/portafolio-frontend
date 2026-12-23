import { apiClient } from './client';
import type { Message } from '../types';

// include_deleted: el admin también muestra la papelera
export const getMessages = (signal?: AbortSignal) =>
  apiClient<Message[]>('/api/messages?include_deleted=true', { signal });

export const markAsRead = (id: string) =>
  apiClient<Message>(`/api/messages/${id}/read`, { method: 'PATCH' });

/** A la papelera. Repetirlo no borra nada: la purga se pide aparte. */
export const deleteMessage = (id: string) =>
  apiClient<void>(`/api/messages/${id}`, { method: 'DELETE' });

/** Borra para siempre un mensaje que ya está en la papelera. */
export const purgeMessage = (id: string) =>
  apiClient<void>(`/api/messages/${id}?purge=true`, { method: 'DELETE' });

export const restoreMessage = (id: string) =>
  apiClient<Message>(`/api/messages/${id}/restore`, { method: 'POST' });
