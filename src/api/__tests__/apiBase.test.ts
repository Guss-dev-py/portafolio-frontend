/**
 * A dónde le habla el frontend. En producción el backend está detrás del mismo
 * dominio (/api: nginx en Docker, rewrite en Vercel); en `vite dev`, en :3001.
 */
import { describe, it, expect } from 'vitest';
import { resolveApiBase } from '../client';

describe('resolveApiBase', () => {
  it('VITE_API_URL manda cuando está definida', () => {
    expect(resolveApiBase({ VITE_API_URL: 'https://api.ejemplo.com', DEV: false })).toBe('https://api.ejemplo.com');
  });

  it('en un build de producción sin variable usa /api del mismo dominio', () => {
    // Si no, un deploy al que le falte la variable le pega a localhost:3001
    // desde el navegador del visitante y el sitio sale sin proyectos.
    expect(resolveApiBase({ DEV: false })).toBe('/api');
  });

  it('en desarrollo sin variable usa el backend local', () => {
    expect(resolveApiBase({ DEV: true })).toBe('http://localhost:3001');
  });
});
