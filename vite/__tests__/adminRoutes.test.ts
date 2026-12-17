/**
 * Las rutas del panel de administración se comparten entre React Router
 * (`src/config/adminRoutes.ts`), `vercel.json` y `nginx.conf`. Cualquier ruta
 * inventada bajo `/admin` (p. ej. `/admin/no-existe` o `/admin/projects/x`)
 * tiene que devolver 404 real con `public/404.html`, no caer en `index.html`.
 */
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { ADMIN_ROUTES } from '../../src/config/adminRoutes';

const raiz = path.resolve(__dirname, '../..');
const leer = (f: string) => fs.readFileSync(path.join(raiz, f), 'utf8');

const INVALID_ADMIN_PATHS = [
  '/admin/no-existe',
  '/admin/no-existe/',
  '/admin/projects/x',
  '/admin/login/extra',
  '/admin/loginx',
  '/adminx',
  '/admin//login',
  '/admin//',
  '/no-existe',
] as const;

/**
 * Convierte un `source` de `vercel.json` en RegExp equivalente al routing de
 * Vercel (`path-to-regexp` estricto + soporte para comodín `/:param*`).
 */
function vercelSourceToRegExp(source: string): RegExp {
  const pattern = source.replace(/\/:[A-Za-z0-9_]+\*/g, '(?:/.*)?');
  return new RegExp(`^${pattern}$`);
}

interface NginxLocation {
  selector: string;
  body: string;
  matches: (pathname: string) => boolean;
}

/** Extrae bloques `location ... { ... }` de `nginx.conf` ignorando comentarios. */
function parseNginxLocations(conf: string): NginxLocation[] {
  const withoutComments = conf.replace(/^\s*#.*$/gm, '');
  const locations: NginxLocation[] = [];
  const regex = /location\s+([^{]+?)\s*\{([^}]*)\}/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(withoutComments)) !== null) {
    const selector = match[1].trim();
    const body = match[2];

    let matches: (pathname: string) => boolean;
    if (selector.startsWith('= ')) {
      const exact = selector.slice(2).trim();
      matches = (p) => p === exact;
    } else if (selector.startsWith('~* ')) {
      const re = new RegExp(selector.slice(3).trim(), 'i');
      matches = (p) => re.test(p);
    } else if (selector.startsWith('~ ')) {
      const re = new RegExp(selector.slice(2).trim());
      matches = (p) => re.test(p);
    } else {
      const prefix = selector.replace(/^\^~\s+/, '').trim();
      matches = (p) => p.startsWith(prefix);
    }

    locations.push({ selector, body, matches });
  }

  return locations;
}

describe('rutas válidas del admin', () => {
  it('vercel.json reescribe a /index.html solo las rutas válidas del admin (con o sin barra final)', () => {
    const config = JSON.parse(leer('vercel.json')) as {
      rewrites: { source: string; destination: string }[];
      headers: { source: string; headers: { key: string; value: string }[] }[];
    };

    const spaMatchers = config.rewrites
      .filter((r) => r.destination === '/index.html')
      .map((r) => vercelSourceToRegExp(r.source));

    expect(spaMatchers.length).toBeGreaterThan(0);

    for (const route of ADMIN_ROUTES) {
      expect(
        spaMatchers.some((re) => re.test(route)),
        `debe matchear ${route}`,
      ).toBe(true);
      expect(
        spaMatchers.some((re) => re.test(`${route}/`)),
        `debe matchear ${route}/`,
      ).toBe(true);
    }

    for (const invalid of INVALID_ADMIN_PATHS) {
      expect(
        spaMatchers.some((re) => re.test(invalid)),
        `NO debe matchear ${invalid}`,
      ).toBe(false);
    }

    const adminHeader = config.headers.find((h) => h.source === '/admin(.*)');
    expect(adminHeader).toBeDefined();
    expect(adminHeader!.headers).toContainEqual({
      key: 'X-Robots-Tag',
      value: expect.stringMatching(/noindex/i),
    });
  });

  it('nginx.conf sirve /index.html solo en las rutas válidas del admin conservando X-Robots-Tag y =404', () => {
    const conf = leer('nginx.conf');
    const locations = parseNginxLocations(conf);
    const adminLocations = locations.filter((loc) =>
      /try_files\s+\/index\.html\s+=404;/.test(loc.body),
    );

    expect(adminLocations).toHaveLength(1);
    const adminBlock = adminLocations[0];

    expect(adminBlock.body).toContain('add_header X-Robots-Tag "noindex, nofollow" always;');

    for (const route of ADMIN_ROUTES) {
      expect(adminBlock.matches(route), `debe matchear ${route}`).toBe(true);
      expect(adminBlock.matches(`${route}/`), `debe matchear ${route}/`).toBe(true);
    }

    for (const invalid of INVALID_ADMIN_PATHS) {
      expect(adminBlock.matches(invalid), `NO debe matchear ${invalid}`).toBe(false);
    }

    expect(conf).toMatch(/error_page\s+404\s+\/404\.html;/);
    expect(conf).toMatch(/location\s+\/\s*\{\s*try_files\s+\$uri\s+\$uri\/\s+=404;/);
  });
});
