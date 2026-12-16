import { normalizeSiteUrl } from './siteUrl';

/** Dominio público con el que se construyó este build (VITE_SITE_URL). */
export const SITE_URL = normalizeSiteUrl(import.meta.env.VITE_SITE_URL as string | undefined);
