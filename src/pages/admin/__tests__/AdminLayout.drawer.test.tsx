/** El cajón de navegación en el teléfono. */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LazyMotion, domAnimation } from 'framer-motion';
import { ToastProvider } from '../../../components/Toast/Toast';

vi.mock('../../../api/client', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  apiClient: vi.fn(async (path: string) => (path.startsWith('/api/health') ? { status: 'ok', db: 'ok' } : [])),
}));
import { AdminLayout } from '../AdminLayout';

let narrow = true;
const listeners = new Set<() => void>();
const setNarrow = (value: boolean) => act(() => { narrow = value; listeners.forEach(l => l()); });

beforeEach(() => {
  narrow = true;
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() { return /max-width/.test(query) && narrow; },
    addEventListener: (_: string, cb: () => void) => listeners.add(cb),
    removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
    addListener: () => {}, removeListener: () => {},
  }));
});
afterEach(() => { vi.unstubAllGlobals(); });

async function renderLayout() {
  render(
    <LazyMotion features={domAnimation}><ToastProvider><MemoryRouter initialEntries={['/admin/projects']}><Routes>
      <Route path="/admin" element={<AdminLayout />}><Route path="projects" element={<h1>Proyectos</h1>} /></Route>
    </Routes></MemoryRouter></ToastProvider></LazyMotion>,
  );
  await act(async () => {});
}
const drawer = () => screen.getByRole('complementary', { hidden: true });
const main = () => screen.getByRole('main', { hidden: true });
const toggle = () => document.querySelector<HTMLElement>('[aria-expanded]')!;

describe('cajón del panel', () => {
  it('cerrado no recibe foco', async () => {
    await renderLayout();
    expect(drawer()).toHaveAttribute('inert');
    expect(main()).not.toHaveAttribute('inert');
  });

  it('abierto toma el foco y deja quieta la página', async () => {
    await renderLayout();
    fireEvent.click(toggle());
    expect(drawer()).not.toHaveAttribute('inert');
    expect(drawer()).toContainElement(document.activeElement as HTMLElement);
    expect(main()).toHaveAttribute('inert');
  });

  it('Escape lo cierra y devuelve el foco', async () => {
    await renderLayout();
    fireEvent.click(toggle());
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    expect(toggle()).toHaveFocus();
  });

  it('en escritorio nunca bloquea nada, aunque haya quedado abierto', async () => {
    await renderLayout();
    fireEvent.click(toggle());
    setNarrow(false);
    expect(drawer()).not.toHaveAttribute('inert');
    expect(main()).not.toHaveAttribute('inert');
  });
});
