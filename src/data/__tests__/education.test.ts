/**
 * El certificado del ITBA: los datos que usan la sección "Sobre mí" y el
 * JSON-LD. Que las imágenes existan y midan lo declarado lo cubre
 * vite/__tests__/certificateImages.test.ts (necesita leer archivos).
 */
import { describe, it, expect } from 'vitest';
import { itbaCertificate, formatIssued } from '../education';

describe('itbaCertificate', () => {
  it('se verifica en POK por https', () => {
    const url = new URL(itbaCertificate.verifyUrl);
    expect(url.protocol).toBe('https:');
    expect(url.hostname).toBe('view.pok.tech');
  });

  it('la fecha de emisión es ISO, como la pide schema.org', () => {
    expect(itbaCertificate.issued).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('la miniatura y la completa conservan la proporción del original', () => {
    const ratios = itbaCertificate.images.map((i) => i.width / i.height);
    for (const r of ratios) expect(r).toBeCloseTo(1754 / 1240, 2);
  });
});

describe('formatIssued', () => {
  it('muestra la fecha como en el certificado, sin correrla por zona horaria', () => {
    expect(formatIssued('2026-12-10')).toBe('10/12/2026');
    expect(formatIssued('2026-01-01')).toBe('01/01/2026');
  });
});
