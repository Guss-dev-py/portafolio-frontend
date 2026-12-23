import { useEffect } from 'react';
import { scrollToSection } from '../utils/scroll';

const SETTLE_MS = 4000;
const USER_INPUT = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;

function hashId(): string {
  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return '';
  }
}

/**
 * Lleva a la sección de `/#seccion` al abrir la página. El navegador lo intenta
 * antes de que React dibuje las secciones, así que solo no llega.
 *
 * Mientras cargan los proyectos y la terminal, lo de arriba cambia de alto: se
 * vuelve a acomodar hasta que la persona toca algo o pasan unos segundos.
 */
export function useHashLanding(): void {
  useEffect(() => {
    const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    if (navigation && navigation.type !== 'navigate') return;

    const id = hashId();
    if (!id || !document.getElementById(id)) return;

    const land = () => scrollToSection(id, 'instant');
    land();

    const observer = new ResizeObserver(land);
    observer.observe(document.body);
    const stop = () => {
      observer.disconnect();
      clearTimeout(timer);
      USER_INPUT.forEach(type => window.removeEventListener(type, stop));
    };
    const timer = setTimeout(stop, SETTLE_MS);
    USER_INPUT.forEach(type => window.addEventListener(type, stop, { passive: true }));
    return stop;
  }, []);
}
