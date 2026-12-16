/**
 * Imágenes del certificado del ITBA: existen en public/ y miden lo que declara
 * src/data/education.ts. Si no, el navegador reserva otro alto y la página
 * salta al cargar la miniatura (CLS). Vive acá y no en src/ porque lee archivos.
 */
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { itbaCertificate } from '../../src/data/education';

/** Ancho y alto de un .webp leyendo su cabecera (VP8, VP8L o VP8X). */
function webpSize(file: string): { width: number; height: number } {
  const d = fs.readFileSync(file);
  const chunk = d.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return { width: 1 + d.readUIntLE(24, 3), height: 1 + d.readUIntLE(27, 3) };
  if (chunk === 'VP8 ') return { width: d.readUInt16LE(26) & 0x3fff, height: d.readUInt16LE(28) & 0x3fff };
  const bits = d.readUInt32LE(21);
  return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
}

const publicDir = path.resolve(__dirname, '../../public');

describe('imágenes del certificado', () => {
  it('cada una existe y mide lo que dice', () => {
    for (const img of itbaCertificate.images) {
      const file = path.join(publicDir, img.src);
      expect(fs.existsSync(file), img.src).toBe(true);
      expect(webpSize(file)).toEqual({ width: img.width, height: img.height });
    }
  });
});
