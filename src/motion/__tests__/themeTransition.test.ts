import { describe, it, expect, vi, afterEach } from 'vitest';
import { withThemeTransition } from '../themeTransition';

const root = document.documentElement;
const reducedMotion = (matches: boolean) => vi.stubGlobal('matchMedia', () => ({ matches }));

/** Imita la API del navegador: corre el cambio y deja a mano el momento en que ya sacó las fotos. */
function fakeViewTransitions() {
  const ends: (() => void)[] = [];
  const start = vi.fn((change: () => void) => {
    change();
    return { ready: new Promise<void>(resolve => ends.push(resolve)), finished: new Promise<void>(() => {}) };
  });
  Object.assign(document, { startViewTransition: start });
  return { start, end: async (i: number) => { ends[i](); await Promise.resolve(); await Promise.resolve(); } };
}

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, 'startViewTransition');
  root.removeAttribute('data-theme-changing');
});

describe('withThemeTransition', () => {
  it('sin soporte del navegador cambia igual', () => {
    reducedMotion(false);
    const change = vi.fn();
    withThemeTransition(change);
    expect(change).toHaveBeenCalledOnce();
  });

  it('con movimiento reducido cambia sin animar', () => {
    reducedMotion(true);
    const { start } = fakeViewTransitions();
    const change = vi.fn();
    withThemeTransition(change);
    expect(change).toHaveBeenCalledOnce();
    expect(start).not.toHaveBeenCalled();
  });

  it('el cambio ocurre adentro de la transición, y la marca se va apenas están las fotos', async () => {
    reducedMotion(false);
    const { start, end } = fakeViewTransitions();
    const change = vi.fn(() => expect(root).toHaveAttribute('data-theme-changing'));
    withThemeTransition(change);
    expect(start).toHaveBeenCalledOnce();
    expect(change).toHaveBeenCalledOnce();
    await end(0);
    expect(root).not.toHaveAttribute('data-theme-changing');
  });

  it('si se toca dos veces seguidas, el fin del primero no corta el segundo', async () => {
    reducedMotion(false);
    const { end } = fakeViewTransitions();
    withThemeTransition(() => {});
    withThemeTransition(() => {});
    await end(0);
    expect(root).toHaveAttribute('data-theme-changing');
    await end(1);
    expect(root).not.toHaveAttribute('data-theme-changing');
  });
});
