import { Analytics } from '@vercel/analytics/react';
import { SITE_URL } from '../../config/site';
import { skipAdmin } from './skipAdmin';

/**
 * Cuenta las visitas con Vercel Web Analytics. Va en el sitio público y no en
 * la raíz de la app: el panel no carga el script. Fuera del dominio publicado
 * (local, Docker, vistas previas) tampoco, porque ahí `/_vercel` no existe.
 */
export function VisitStats() {
  if (window.location.origin !== SITE_URL) return null;
  return <Analytics beforeSend={skipAdmin} />;
}
