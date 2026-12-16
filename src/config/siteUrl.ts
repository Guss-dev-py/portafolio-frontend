/**
 * Dominio público del portfolio. Sin dependencias del navegador ni de Vite:
 * lo usan el plugin de build (vite/siteUrlPlugin.ts) y el código de la app
 * (src/config/site.ts), así que el default vive en un solo lugar.
 */
export const DEFAULT_SITE_URL = 'https://freire.ucielbustamante.com';

/**
 * Valida y normaliza VITE_SITE_URL: un origen https, sin ruta ni barra final.
 * Un canonical mal formado no da ningún error visible, sólo deja de indexarse
 * el sitio; por eso esto corta el build en vez de dejarlo pasar.
 */
export function normalizeSiteUrl(raw: string | undefined): string {
  const value = (raw ?? '').trim();
  if (value === '') return DEFAULT_SITE_URL;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`VITE_SITE_URL no es una URL válida: "${value}"`);
  }
  if (url.protocol !== 'https:' || (url.pathname !== '/' && url.pathname !== '') || url.search || url.hash) {
    throw new Error(`VITE_SITE_URL tiene que ser un origen https sin ruta (p. ej. https://augusto.vercel.app), no "${value}"`);
  }
  return url.origin;
}
