/**
 * Una ruta que no existe responde 404 con una página propia, en Vercel y en el
 * nginx de Docker. Antes cualquier ruta devolvía la home con 200 (soft 404).
 * Vive acá porque lee archivos.
 */
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const raiz = path.resolve(__dirname, '../..');
const leer = (f: string) => fs.readFileSync(path.join(raiz, f), 'utf8');

describe('404 de verdad', () => {
  it('Vercel reescribe a la SPA solo rutas explícitas del admin, sin comodín :path*', () => {
    const { rewrites } = JSON.parse(leer('vercel.json')) as { rewrites: { source: string; destination: string }[] };
    const aLaSpa = rewrites.filter((r) => r.destination === '/index.html').map((r) => r.source);
    expect(aLaSpa.length).toBeGreaterThan(0);
    expect(aLaSpa.every((s) => s.startsWith('/admin') && !s.includes(':path*'))).toBe(true);
  });

  it('nginx devuelve 404 con la misma página fuera de la home y el admin', () => {
    const conf = leer('nginx.conf');
    expect(conf).toMatch(/error_page 404 \/404\.html;/);
    expect(conf).toMatch(/location \/ \{\s*try_files \$uri \$uri\/ =404;/);
  });

  it('public/404.html no se indexa y lleva de vuelta al inicio', () => {
    const html = leer('public/404.html');
    expect(html).toContain('<html lang="es">');
    expect(html).toContain('<meta name="robots" content="noindex" />');
    expect(html).toMatch(/<a href="\/"[^>]*>/);
  });
});
