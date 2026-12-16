/**
 * Caja de doble trazo (╔═╗) alrededor de un texto corto, para los estados del
 * sitio que se dibujan como en una terminal.
 *
 * Solo admite caracteres que ocupan una celda monoespaciada: ASCII imprimible,
 * las letras del castellano y unos pocos signos medidos en Chrome. Un emoji o
 * un dingbat como ✉ cae a otra fuente, ocupa dos celdas y empuja el borde
 * derecho de su línea.
 */
const SINGLE_CELL = /^[ -~áéíóúüñÁÉÍÓÚÜÑ¡¿✓·›]$/u;

export function asciiBox(label: string): string {
  for (const ch of label) {
    if (!SINGLE_CELL.test(ch)) {
      throw new Error(`asciiBox: "${ch}" no ocupa una sola celda y rompería el borde de la caja`);
    }
  }
  const inner = [...label].length + 4;
  return [
    `╔${'═'.repeat(inner)}╗`,
    `║  ${label}  ║`,
    `╚${'═'.repeat(inner)}╝`,
  ].join('\n');
}
