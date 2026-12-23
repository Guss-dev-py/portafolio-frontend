/** Cabeceras de seguridad: las mismas en Vercel y en nginx, y sin scripts en línea. */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';

const read = (path: string) => readFileSync(resolve(__dirname, '../..', path), 'utf8');

const vercel = JSON.parse(read('vercel.json')) as {
  headers: { source: string; headers: { key: string; value: string }[] }[];
};
const everywhere = Object.fromEntries(
  vercel.headers.find((h) => h.source === '/(.*)')!.headers.map((h) => [h.key, h.value]),
);
const nginxHeaders = Object.fromEntries(
  [...read('nginx-headers.conf').matchAll(/^add_header (\S+) "([^"]*)" always;$/gm)].map((m) => [m[1], m[2]]),
);
const csp = Object.fromEntries(
  everywhere['Content-Security-Policy'].split('; ').map((d) => [d.split(' ')[0], d.split(' ').slice(1)]),
);

describe('cabeceras de seguridad', () => {
  it('Vercel y nginx mandan exactamente las mismas', () => {
    expect(nginxHeaders).toEqual(everywhere);
  });

  it('solo corren scripts propios', () => {
    expect(csp['script-src']).toEqual(["'self'"]);
    expect(csp['default-src']).toEqual(["'self'"]);
    expect(csp['object-src']).toEqual(["'none'"]);
    expect(csp['base-uri']).toEqual(["'self'"]);
    expect(csp['connect-src']).toEqual(["'self'"]);
  });

  it.each(['index.html', 'public/404.html'])('%s no trae scripts en línea', (file) => {
    const inline = [...read(file).matchAll(/<script(?![^>]*\bsrc=)([^>]*)>/g)].map((m) => m[1]);
    expect(inline.filter((attrs) => !attrs.includes('application/ld+json'))).toEqual([]);
    expect(read(file)).not.toMatch(/\son[a-z]+="/);
  });

  // Un `add_header` propio hace que el bloque pierda todos los heredados.
  it('cada bloque de nginx que agrega una cabecera vuelve a incluir estas', () => {
    const conf = read('nginx.conf').replace(/^\s*#.*$/gm, '');
    const blocks = [...conf.matchAll(/location [^{]*\{([^}]*)\}/g)].map((m) => m[1]);
    const own = blocks.filter((b) => b.includes('add_header'));
    expect(own.length).toBeGreaterThan(0);
    own.forEach((b) => expect(b).toContain('include /etc/nginx/snippets/headers.conf;'));
    expect(conf.replace(/location [^{]*\{[^}]*\}/g, '')).toContain('include /etc/nginx/snippets/headers.conf;');
  });
});
