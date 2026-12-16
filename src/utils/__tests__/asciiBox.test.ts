/**
 * Cajas de caracteres de dibujo (╔═╗). Se rompen si una línea tiene un glifo
 * más ancho que una celda: el ✉ del admin medía 2,08 celdas en Chrome (cae a
 * la fuente de emoji) y empujaba el borde derecho.
 */
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { asciiBox } from '../asciiBox';

const cells = (line: string) => [...line].length;

describe('asciiBox', () => {
  it('arma tres líneas con el texto centrado entre márgenes de dos celdas', () => {
    expect(asciiBox('@ sin msg')).toBe('╔═════════════╗\n║  @ sin msg  ║\n╚═════════════╝');
  });

  it('property: las tres líneas miden lo mismo para cualquier texto de una celda por carácter', () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[ -~áéíóúñÁÉÍÓÚÑ✓·]{1,30}$/), (label) => {
        const lines = asciiBox(label).split('\n');
        expect(lines).toHaveLength(3);
        expect(new Set(lines.map(cells)).size).toBe(1);
      }),
    );
  });

  it('rechaza glifos que el navegador dibuja más anchos que una celda', () => {
    expect(() => asciiBox('✉ sin msg')).toThrow(/✉/);
    expect(() => asciiBox('listo 🚀')).toThrow(/🚀/);
  });

  it('no deja espacios delante: la caja se centra sola en su contenedor', () => {
    expect(asciiBox('x').startsWith('╔')).toBe(true);
  });
});
