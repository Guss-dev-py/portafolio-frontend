/** El menú del teléfono y los enlaces a secciones. */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { NavigationBar } from '../NavigationBar';

let wide = false;
let onWide: ((e: { matches: boolean }) => void) | null = null;

beforeEach(() => {
  wide = false;
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: /min-width/.test(query) && wide,
    media: query,
    addEventListener: (_: string, cb: typeof onWide) => { if (/min-width/.test(query)) onWide = cb; },
    removeEventListener: () => { onWide = null; },
    addListener: () => {}, removeListener: () => {},
  }));
});
afterEach(() => { vi.unstubAllGlobals(); });

const toggle = () => screen.getByRole('button', { name: /menú/ });
const menu = () => document.getElementById('mobile-menu')!;

describe('NavigationBar · menú', () => {
  it('se cierra al pasar al ancho de escritorio, que no tiene botón para cerrarlo', () => {
    render(<NavigationBar />);
    fireEvent.click(toggle());
    expect(document.body.style.overflow).toBe('hidden');

    act(() => { wide = true; onWide!({ matches: true }); });

    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    expect(document.body.style.overflow).toBe('');
  });

  it('elegir una sección cierra el menú y deja que el navegador vaya', () => {
    render(<NavigationBar />);
    fireEvent.click(toggle());
    const notPrevented = fireEvent.click(within(menu()).getByRole('link', { name: /Proyectos/, hidden: true }));

    expect(notPrevented).toBe(true);
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    // El foco sigue a la sección, no vuelve al botón.
    expect(toggle()).not.toHaveFocus();
  });

  it('Escape cierra y devuelve el foco al botón', () => {
    render(<NavigationBar />);
    fireEvent.click(toggle());
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(toggle()).toHaveFocus();
  });

  it('los enlaces de escritorio guardan la sección en el historial', () => {
    render(<NavigationBar />);
    const nav = screen.getByRole('navigation');
    expect(fireEvent.click(within(nav).getByRole('link', { name: /Contacto/ }))).toBe(true);
  });
});
