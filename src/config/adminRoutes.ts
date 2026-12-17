/**
 * Rutas válidas del panel de administración.
 *
 * Fuente única compartida entre `src/App.tsx` (React Router) y el test de
 * configuración (`vite/__tests__/adminRoutes.test.ts`), que comprueba que
 * `vercel.json` y `nginx.conf` aceptan solo estas rutas y devuelven 404 para
 * cualquier otra bajo `/admin`.
 */
export const ADMIN_BASE = '/admin';

export const ADMIN_SEGMENTS = {
  login: 'login',
  projects: 'projects',
  messages: 'messages',
  settings: 'settings',
  logs: 'logs',
} as const;

export const ADMIN_ROUTES: readonly string[] = [
  ADMIN_BASE,
  ...Object.values(ADMIN_SEGMENTS).map((segment) => `${ADMIN_BASE}/${segment}`),
];
