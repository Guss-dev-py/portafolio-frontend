import { apiBlob, apiClient } from './client';

/** La dirección pública del CV publicado. No cambia al subir otro. */
export const PUBLIC_CV_URL = '/cv.pdf';

export interface Cv {
  id: string;
  filename: string;
  sizeBytes: number;
  isCurrent: boolean;
  createdAt: string;
}

export function getCvHistory(signal?: AbortSignal): Promise<Cv[]> {
  return apiClient<Cv[]>('/api/cv/history', { signal });
}

/** El que se sube queda publicado. */
export function uploadCv(file: File): Promise<Cv> {
  const body = new FormData();
  body.append('file', file);
  return apiClient<Cv>('/api/cv', { method: 'POST', body });
}

export function publishCv(id: string): Promise<Cv> {
  return apiClient<Cv>(`/api/cv/${id}/current`, { method: 'PUT' });
}

export function deleteCv(id: string): Promise<void> {
  return apiClient<void>(`/api/cv/${id}`, { method: 'DELETE' });
}

export function downloadCv(id: string): Promise<Blob> {
  return apiBlob(`/api/cv/${id}/file`);
}
