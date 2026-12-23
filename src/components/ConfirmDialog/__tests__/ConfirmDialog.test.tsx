/**
 * Una confirmación vale una sola vez: el botón sigue en pantalla mientras corre
 * la acción y durante la animación de salida, y un doble clic la repetía.
 */

import { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { act, render, screen, fireEvent } from '@testing-library/react';
import { ConfirmDialog } from '../ConfirmDialog';

function setup(onConfirm: () => void | Promise<void>, onCancel = vi.fn()) {
  const props = { title: 'Eliminar', body: 'cuerpo', confirmLabel: 'Eliminar', onConfirm, onCancel };
  const view = render(<ConfirmDialog open {...props} />);
  return { ...view, onCancel, setOpen: (open: boolean) => view.rerender(<ConfirmDialog open={open} {...props} />) };
}

describe('ConfirmDialog', () => {
  it('doble clic en confirmar corre la acción una sola vez', () => {
    const onConfirm = vi.fn(() => new Promise<void>(() => {}));
    setup(onConfirm);

    const button = screen.getByRole('button', { name: 'Eliminar' });
    fireEvent.click(button);
    fireEvent.click(button);

    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('un clic mientras el diálogo se está yendo no repite la acción', async () => {
    const onConfirm = vi.fn(async () => {});
    const { setOpen } = setup(onConfirm);

    const button = screen.getByRole('button', { name: 'Eliminar' });
    await act(async () => { fireEvent.click(button); });
    setOpen(false);
    fireEvent.click(button);

    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('al volver a abrirse acepta una confirmación nueva', async () => {
    const onConfirm = vi.fn(async () => {});
    const { setOpen } = setup(onConfirm);

    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Eliminar' })); });
    setOpen(false);
    setOpen(true);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Eliminar' })); });

    expect(onConfirm).toHaveBeenCalledTimes(2);
  });

  it('mientras la acción corre, Cancelar y Escape no cierran el diálogo', () => {
    const { onCancel } = setup(() => new Promise<void>(() => {}));

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(onCancel).not.toHaveBeenCalled();
  });

  it('un re-render del padre no devuelve el foco a Cancelar ni pierde a quién devolvérselo', () => {
    function Host() {
      const [open, setOpen] = useState(false);
      const [n, setN] = useState(0);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>abrir</button>
          <button type="button" onClick={() => setN(n + 1)}>contar {n}</button>
          <ConfirmDialog open={open} title="t" body="b" confirmLabel="Sí" onConfirm={() => setOpen(false)} onCancel={() => setOpen(false)} />
        </>
      );
    }
    render(<Host />);
    const opener = screen.getByRole('button', { name: 'abrir' });
    opener.focus();
    fireEvent.click(opener);
    screen.getByRole('button', { name: 'Sí' }).focus();

    fireEvent.click(screen.getByRole('button', { name: /contar/ }));
    expect(screen.getByRole('button', { name: 'Sí' })).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(opener).toHaveFocus();
  });
});
