/**
 * framer-motion se carga en dos partes (ADR 0002): el componente `m` va en el
 * chunk inicial y las features de animación llegan después, con LazyMotion.
 * Un solo `motion.div` en cualquier componente vuelve a meter todo el paquete
 * en la carga inicial, así que ninguno puede usarlo. Vive acá porque lee archivos.
 */
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const SRC = path.resolve(__dirname, '../../src');

function archivos(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === '__tests__' ? [] : archivos(p);
    return /\.tsx?$/.test(e.name) ? [p] : [];
  });
}

describe('framer-motion diferido', () => {
  it('ningún componente usa `motion`: todos usan `m`', () => {
    const conMotion = archivos(SRC).filter((f) => {
      const s = fs.readFileSync(f, 'utf8');
      return /import\s*\{[^}]*\bmotion\b[^}]*\}\s*from\s*'framer-motion'/.test(s) || /<motion\./.test(s);
    });
    expect(conMotion.map((f) => path.relative(SRC, f))).toEqual([]);
  });

  it('la app monta LazyMotion en modo estricto con las features diferidas', () => {
    const app = fs.readFileSync(path.join(SRC, 'App.tsx'), 'utf8');
    expect(app).toMatch(/<LazyMotion[^>]*\bstrict\b/);
    expect(app).toMatch(/import\(['"][^'"]*motion\/features['"]\)/);
  });
});
