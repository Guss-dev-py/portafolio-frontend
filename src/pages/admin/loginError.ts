import { ApiError } from '../../api/client';

export function describeLoginError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 401) return 'Credenciales inválidas. Intentá de nuevo.';
    if (err.status === 429) return 'Demasiados intentos. Esperá 15 minutos y volvé a probar.';
    return err.message;
  }
  return 'No se pudo iniciar sesión. Probá de nuevo.';
}
