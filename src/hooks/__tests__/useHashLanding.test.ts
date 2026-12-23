/** Abrir /#proyectos: el navegador busca el ancla antes de que React la dibuje. */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useHashLanding } from '../useHashLanding';

let resize: () => void = () => {};
const disconnect = vi.fn();
const scrollTo = vi.fn();
let navigationType = 'navigate';

beforeEach(() => {
  vi.useFakeTimers();
  scrollTo.mockClear(); disconnect.mockClear();
  navigationType = 'navigate';
  vi.stubGlobal('ResizeObserver', class { constructor(cb: () => void) { resize = cb; } observe() {} disconnect = disconnect; });
  vi.stubGlobal('scrollTo', scrollTo);
  vi.spyOn(performance, 'getEntriesByType').mockImplementation(() => [{ type: navigationType }] as unknown as PerformanceEntryList);
  document.body.innerHTML = '<section id="proyectos"></section>';
  vi.spyOn(document.getElementById('proyectos')!, 'getBoundingClientRect').mockReturnValue({ top: 900 } as DOMRect);
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); window.location.hash = ''; });

const open = (hash: string) => { window.location.hash = hash; return renderHook(() => useHashLanding()); };

describe('useHashLanding', () => {
  it('va a la sección, sin animación y debajo de la barra', () => {
    open('#proyectos');
    expect(scrollTo).toHaveBeenCalledWith({ top: 840, behavior: 'instant' });
  });

  it('si lo de arriba cambia de alto, se vuelve a acomodar', () => {
    open('#proyectos');
    act(() => { resize(); });
    expect(scrollTo).toHaveBeenCalledTimes(2);
  });

  it.each(['wheel', 'touchstart', 'keydown', 'pointerdown'])('deja de acomodar cuando la persona usa la página (%s)', (type) => {
    open('#proyectos');
    window.dispatchEvent(new Event(type));
    expect(disconnect).toHaveBeenCalled();
  });

  it('y también pasado un rato', () => {
    open('#proyectos');
    vi.advanceTimersByTime(5000);
    expect(disconnect).toHaveBeenCalled();
  });

  it.each(['reload', 'back_forward'])('en %s respeta la posición que restaura el navegador', (type) => {
    navigationType = type;
    open('#proyectos');
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it.each(['', '#no-existe', '#%E0%A4%A'])('no hace nada con "%s"', (hash) => {
    open(hash);
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
