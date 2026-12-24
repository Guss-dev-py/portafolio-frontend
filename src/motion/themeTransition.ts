import { flushSync } from 'react-dom';

let running = 0;

/**
 * Cambia de tema con la transición de vistas del navegador: saca una foto del
 * tema viejo, aplica `change` y pasa a la nueva como dice `index.css`. Sin
 * soporte, o con movimiento reducido, el cambio es inmediato.
 */
export function withThemeTransition(change: () => void) {
  if (!document.startViewTransition || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    change();
    return;
  }
  const root = document.documentElement;
  const turn = ++running;
  root.dataset.themeChanging = '';
  const done = () => { if (turn === running) delete root.dataset.themeChanging; };
  // flushSync: la foto nueva se saca apenas vuelve esta función. Con las fotos
  // sacadas, lo que se toque durante el efecto se puede volver a animar.
  document.startViewTransition(() => flushSync(change)).ready.then(done, done);
}
