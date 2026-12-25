import type { BeforeSendEvent } from '@vercel/analytics/react';
import { ADMIN_ROUTES } from '../../config/adminRoutes';

/** Descarta las pantallas del panel: volver atrás desde el sitio llega ahí sin recargar. */
export function skipAdmin(event: BeforeSendEvent): BeforeSendEvent | null {
  const path = new URL(event.url).pathname.replace(/\/$/, '');
  return ADMIN_ROUTES.includes(path) ? null : event;
}
