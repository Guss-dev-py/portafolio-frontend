import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { normalizeSiteUrl } from '../src/config/siteUrl';

/** Marca que llevan index.html y las plantillas de seo/ donde va el dominio. */
export const SITE_URL_TOKEN = '__SITE_URL__';

/** Archivos para crawlers que dependen del dominio. Viven en seo/, no en public/. */
export const SEO_FILES = ['robots.txt', 'sitemap.xml', 'llms.txt'] as const;

const CONTENT_TYPES: Record<string, string> = {
  'robots.txt': 'text/plain; charset=utf-8',
  'sitemap.xml': 'application/xml; charset=utf-8',
  'llms.txt': 'text/plain; charset=utf-8',
};

export function fillSiteUrl(text: string, siteUrl: string): string {
  return text.split(SITE_URL_TOKEN).join(siteUrl);
}

/**
 * Pone el dominio público (VITE_SITE_URL) en el HTML crudo y en los archivos
 * para crawlers. Va en el build y no en el navegador: Google puede quedarse con
 * el canonical del HTML crudo aunque JS lo cambie, y los crawlers de IA ni
 * ejecutan JS.
 */
export function siteUrlPlugin(options: { siteUrl?: string; templatesDir: string }): Plugin {
  const siteUrl = normalizeSiteUrl(options.siteUrl);
  const render = (name: string) =>
    fillSiteUrl(fs.readFileSync(path.join(options.templatesDir, name), 'utf8'), siteUrl);

  return {
    name: 'site-url',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        if (!html.includes(SITE_URL_TOKEN)) {
          throw new Error(
            `[site-url] index.html no trae ${SITE_URL_TOKEN}: el canonical quedaría con un dominio fijo.`,
          );
        }
        return fillSiteUrl(html, siteUrl);
      },
    },
    // En `vite dev` también se sirven, para poder mirarlos.
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = (req.url ?? '').split('?')[0].replace(/^\//, '');
        if (!(SEO_FILES as readonly string[]).includes(name)) return next();
        res.setHeader('Content-Type', CONTENT_TYPES[name]);
        res.end(render(name));
      });
    },
    generateBundle() {
      for (const name of SEO_FILES) {
        this.emitFile({ type: 'asset', fileName: name, source: render(name) });
      }
    },
  };
}
