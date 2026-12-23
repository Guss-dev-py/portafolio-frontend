import { clearDraft } from './projects/projectDraft';

/** Cierre de sesión pedido por el usuario: no deja nada en la pestaña. */
export function endSession(): void {
  localStorage.removeItem('token');
  clearDraft();
}
