/** `/cv.pdf` es la dirección pública del CV, y lo sirve la API: Vercel y nginx la reenvían. */

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';

const path = (file: string) => resolve(__dirname, '../..', file);
const read = (file: string) => readFileSync(path(file), 'utf8');

describe('/cv.pdf', () => {
  it('Vercel lo pide a la misma API que el resto', () => {
    const { rewrites } = JSON.parse(read('vercel.json')) as { rewrites: { source: string; destination: string }[] };
    const api = rewrites.find(r => r.source === '/api/:path*')!.destination.replace('/:path*', '');
    expect(rewrites.find(r => r.source === '/cv.pdf')?.destination).toBe(`${api}/cv`);
  });

  it('nginx lo pide a la API y, si está caída, sirve el inicial', () => {
    const block = read('nginx.conf').match(/location = \/cv\.pdf \{([^}]*\}?[^}]*)\}/)?.[1] ?? '';
    expect(block).toMatch(/proxy_pass http:\/\/backend:\$\{BACKEND_PORT\}\/api\/cv;/);
    expect(block).toMatch(/error_page 502 503 504 =200 \/cv-inicial\.pdf;/);
  });

  // Los archivos del sitio tienen prioridad: taparía para siempre al del panel.
  it('no hay un archivo con ese nombre, y sí el inicial', () => {
    expect(existsSync(path('public/cv.pdf'))).toBe(false);
    expect(read('public/cv-inicial.pdf').startsWith('%PDF-')).toBe(true);
  });
});
