/** Atajos del panel: nunca actúan sobre lo que se está escribiendo. */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { useAdminShortcuts } from '../useAdminShortcuts';

const actions = { goTo: vi.fn(), focusSearch: vi.fn(), createProject: vi.fn(), openPalette: vi.fn() };

function Host({ modal = false }: { modal?: boolean }) {
  useAdminShortcuts(actions);
  return (
    <>
      <input aria-label="campo" />
      <div aria-label="editable" contentEditable suppressContentEditableWarning />
      {modal && <div role="dialog" aria-modal="true" />}
    </>
  );
}
const press = (key: string, target: Element = document.body, over = {}) => fireEvent.keyDown(target, { key, ...over });

beforeEach(() => { vi.clearAllMocks(); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('useAdminShortcuts', () => {
  it.each([['p', 'projects'], ['m', 'messages'], ['l', 'logs'], ['s', 'settings']])('g y %s va a %s', (key, page) => {
    render(<Host />);
    press('g'); press(key);
    expect(actions.goTo).toHaveBeenCalledExactlyOnceWith(page);
  });

  it('g y una tecla sin destino cancela el atajo: lo que sigue no navega', () => {
    render(<Host />);
    press('g'); press('x'); press('m');
    expect(actions.goTo).not.toHaveBeenCalled();
  });

  it('g y después escribir en un campo no navega', () => {
    render(<Host />);
    press('g');
    const input = screen.getByLabelText('campo');
    for (const key of 'mis pruebas') press(key, input);
    expect(actions.goTo).not.toHaveBeenCalled();
  });

  it('g caduca si no sigue nada', () => {
    render(<Host />);
    press('g');
    vi.advanceTimersByTime(1300);
    press('m');
    expect(actions.goTo).not.toHaveBeenCalled();
  });

  it('n y / no actúan escribiendo, con un diálogo abierto ni con Ctrl o Alt', () => {
    const { rerender } = render(<Host />);
    press('n', screen.getByLabelText('campo'));
    press('/', screen.getByLabelText('campo'));
    press('n', document.body, { ctrlKey: true });
    press('n', document.body, { altKey: true });
    rerender(<Host modal />);
    press('n'); press('/');
    expect(actions.createProject).not.toHaveBeenCalled();
    expect(actions.focusSearch).not.toHaveBeenCalled();
  });

  it('Ctrl+K no abre la paleta encima de otro diálogo, ni el buscador del navegador', () => {
    render(<Host modal />);
    expect(press('k', document.body, { ctrlKey: true })).toBe(false);
    expect(actions.openPalette).not.toHaveBeenCalled();
  });

  it('n crea, / busca y Ctrl+K abre la paleta también desde un campo', () => {
    render(<Host />);
    press('n'); press('/');
    press('k', screen.getByLabelText('campo'), { ctrlKey: true });
    expect(actions.createProject).toHaveBeenCalledOnce();
    expect(actions.focusSearch).toHaveBeenCalledOnce();
    expect(actions.openPalette).toHaveBeenCalledOnce();
  });
});
