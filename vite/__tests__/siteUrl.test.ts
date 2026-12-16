/**
 * El dominio público sale de VITE_SITE_URL en el build. Canonical, Open Graph,
 * JSON-LD, sitemap, robots y llms.txt lo llevan en el HTML/archivo crudo: un
 * crawler sin JS tiene que verlo igual que Google (ver seo-technical).
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { normalizeSiteUrl, DEFAULT_SITE_URL } from '../../src/config/siteUrl';
import { siteUrlPlugin, fillSiteUrl, SITE_URL_TOKEN, SEO_FILES } from '../siteUrlPlugin';

describe('normalizeSiteUrl', () => {
  it('sin variable usa el dominio actual del portfolio', () => {
    expect(normalizeSiteUrl(undefined)).toBe(DEFAULT_SITE_URL);
    expect(normalizeSiteUrl('')).toBe(DEFAULT_SITE_URL);
  });

  it('saca la barra final: las URLs se arman como SITE + "/ruta"', () => {
    expect(normalizeSiteUrl('https://augusto.vercel.app/')).toBe('https://augusto.vercel.app');
  });

  it('rechaza lo que no sea un origen https: un canonical roto no avisa', () => {
    expect(() => normalizeSiteUrl('http://augusto.dev')).toThrow(/VITE_SITE_URL/);
    expect(() => normalizeSiteUrl('augusto.dev')).toThrow(/VITE_SITE_URL/);
    expect(() => normalizeSiteUrl('https://augusto.dev/portfolio')).toThrow(/VITE_SITE_URL/);
  });
});

describe('siteUrlPlugin', () => {
  let dir: string;
  const site = 'https://augusto.vercel.app';

  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'seo-'));
    for (const name of SEO_FILES) {
      fs.writeFileSync(path.join(dir, name), `${name} → ${SITE_URL_TOKEN}/`);
    }
  });
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

  function htmlHandler() {
    const hook = siteUrlPlugin({ siteUrl: site, templatesDir: dir }).transformIndexHtml as {
      handler: (html: string) => string;
    };
    return hook.handler;
  }

  it('reemplaza el dominio en todo el index.html', () => {
    const out = htmlHandler()(`<link rel="canonical" href="${SITE_URL_TOKEN}/" /><meta content="${SITE_URL_TOKEN}/og-image.png">`);
    expect(out).toBe(`<link rel="canonical" href="${site}/" /><meta content="${site}/og-image.png">`);
  });

  it('si el index.html no trae la marca, el build falla en vez de publicar un canonical viejo', () => {
    expect(() => htmlHandler()('<link rel="canonical" href="https://otro.com/" />')).toThrow(SITE_URL_TOKEN);
  });

  it('emite robots.txt, sitemap.xml y llms.txt con el dominio', () => {
    const emitted: Array<{ fileName: string; source: string }> = [];
    const plugin = siteUrlPlugin({ siteUrl: site, templatesDir: dir });
    (plugin.generateBundle as (this: unknown) => void).call({
      emitFile: (f: { fileName: string; source: string }) => emitted.push(f),
    });

    expect(emitted.map((f) => f.fileName).sort()).toEqual([...SEO_FILES].sort());
    for (const f of emitted) {
      expect(f.source).toContain(`${site}/`);
      expect(f.source).not.toContain(SITE_URL_TOKEN);
    }
  });

  it('las plantillas reales del repo llevan la marca y ningún dominio fijo', () => {
    const real = path.resolve(__dirname, '../../seo');
    for (const name of SEO_FILES) {
      const text = fs.readFileSync(path.join(real, name), 'utf8');
      expect(text).toContain(SITE_URL_TOKEN);
      expect(text).not.toContain('ucielbustamante');
    }
    const html = fs.readFileSync(path.resolve(__dirname, '../../index.html'), 'utf8');
    expect(html).not.toContain('ucielbustamante');
    expect(fillSiteUrl(html, site)).toContain(`<link rel="canonical" href="${site}/" />`);
  });
});
