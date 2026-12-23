/**
 * Borrar mensajes sin perder ninguno por accidente. A diferencia de
 * MessagesPage.test, la API falsa cambia de estado como el hook real: los
 * fallos que cubre aparecen recién con la lista ya modificada.
 */

import { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import type { Message } from '../../../types';
import { AdminContext, type AdminContextValue } from '../adminContext';
import { ToastProvider } from '../../../components/Toast/Toast';
import MessagesPage from '../MessagesPage';

function makeMessage(i: number, over: Partial<Message> = {}): Message {
  return {
    id: `00000000-0000-0000-0000-${String(i).padStart(12, '0')}`,
    name: `Remitente ${i}`,
    email: `persona${i}@example.com`,
    message: `Mensaje de prueba número ${i} con contenido suficiente.`,
    status: 'read',
    createdAt: new Date(Date.now() - i * 3_600_000).toISOString(),
    deletedAt: null,
    ...over,
  };
}

const trash = vi.fn<(id: string) => Promise<void>>(async () => {});
const purge = vi.fn<(id: string) => Promise<void>>(async () => {});
const read = vi.fn<(id: string) => Promise<void>>(async () => {});

function Host({ initial }: { initial: Message[] }) {
  const [messages, setMessages] = useState(initial);
  const patch = (id: string, over: Partial<Message>) =>
    setMessages(prev => prev.map(m => (m.id === id ? { ...m, ...over } : m)));
  const ctx = {
    searchRef: { current: null },
    messagesApi: {
      messages, loading: false, error: null, unreadCount: 0,
      readMessage: async (id: string) => {
        await read(id);
        patch(id, { status: 'read' });
        return { ...initial.find(m => m.id === id)!, status: 'read' as const };
      },
      removeMessage: async (id: string) => {
        await trash(id);
        patch(id, { deletedAt: new Date().toISOString() });
      },
      purgeMessage: async (id: string) => {
        await purge(id);
        setMessages(prev => prev.filter(m => m.id !== id));
      },
      restore: vi.fn(),
    },
  } as unknown as AdminContextValue;
  return (
    <ToastProvider>
      <AdminContext value={ctx}><MessagesPage /></AdminContext>
    </ToastProvider>
  );
}

const box = (i: number) => screen.getByRole('checkbox', { name: `Seleccionar mensaje de Remitente ${i}` });
const bulk = () => screen.queryByRole('button', { name: /^Eliminar \(\d+\)$/ });
const dialog = () => screen.getByRole('dialog');
const confirm = () => fireEvent.click(dialog().querySelectorAll('button')[1]);

beforeEach(() => { vi.clearAllMocks(); });

describe('selección múltiple', () => {
  it('un mensaje marcado que se borra con ✕ deja de contar', async () => {
    render(<Host initial={[makeMessage(1), makeMessage(2)]} />);
    fireEvent.click(box(1));
    fireEvent.click(screen.getAllByRole('button', { name: /^Eliminar mensaje de/ })[0]);
    await act(async () => { confirm(); });

    await waitFor(() => expect(screen.queryByText('Remitente 1')).not.toBeInTheDocument());
    expect(bulk()).not.toBeInTheDocument();
  });

  it('y no aparece marcado al entrar a la papelera, donde borrar es para siempre', async () => {
    render(<Host initial={[makeMessage(1), makeMessage(2)]} />);
    fireEvent.click(box(1));
    fireEvent.click(screen.getAllByRole('button', { name: /^Eliminar mensaje de/ })[0]);
    await act(async () => { confirm(); });
    fireEvent.click(screen.getByRole('button', { name: /Papelera/ }));

    expect(box(1)).not.toBeChecked();
    expect(bulk()).not.toBeInTheDocument();
  });

  it('cambiar de filtro vacía la selección', () => {
    render(<Host initial={[makeMessage(1), makeMessage(2)]} />);
    fireEvent.click(box(1));
    fireEvent.click(screen.getByRole('button', { name: 'Leídos' }));

    expect(bulk()).not.toBeInTheDocument();
  });

  it('el lote alcanza solo a lo que la búsqueda deja a la vista', async () => {
    render(<Host initial={[makeMessage(1), makeMessage(2)]} />);
    fireEvent.click(box(1));
    fireEvent.click(box(2));
    fireEvent.change(screen.getByPlaceholderText('buscar mensaje...'), { target: { value: 'persona2@' } });

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar (1)' }));
    await act(async () => { confirm(); });

    expect(trash).toHaveBeenCalledExactlyOnceWith(makeMessage(2).id);
  });

  it('si uno falla queda marcado para reintentar y su detalle sigue abierto', async () => {
    trash.mockImplementation(async id => { if (id === makeMessage(1).id) throw new Error('caída'); });
    render(<Host initial={[makeMessage(1), makeMessage(2)]} />);
    fireEvent.click(screen.getByText('Remitente 1'));
    fireEvent.click(box(1));
    fireEvent.click(box(2));
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar (2)' }));
    await act(async () => { confirm(); });

    expect(box(1)).toBeChecked();
    expect(screen.getByRole('button', { name: 'Eliminar (1)' })).toBeInTheDocument();
    expect(screen.getByText(makeMessage(1).message)).toBeInTheDocument();
    trash.mockImplementation(async () => {});
  });
});

describe('papelera y borrado definitivo son pedidos distintos', () => {
  it('un mensaje activo va a la papelera y el diálogo avisa que se puede restaurar', async () => {
    render(<Host initial={[makeMessage(1)]} />);
    fireEvent.click(screen.getByRole('button', { name: /^Eliminar mensaje de/ }));

    expect(dialog()).toHaveTextContent(/papelera/i);
    expect(dialog()).not.toHaveTextContent(/no se puede deshacer/i);
    await act(async () => { confirm(); });
    expect(trash).toHaveBeenCalledOnce();
    expect(purge).not.toHaveBeenCalled();
  });

  it('desde la papelera se purga y el diálogo avisa que no tiene vuelta', async () => {
    render(<Host initial={[makeMessage(1, { deletedAt: new Date().toISOString() })]} />);
    fireEvent.click(screen.getByRole('button', { name: /Papelera/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Eliminar mensaje de/ }));

    expect(dialog()).toHaveTextContent(/no se puede deshacer/i);
    await act(async () => { confirm(); });
    expect(purge).toHaveBeenCalledOnce();
    expect(trash).not.toHaveBeenCalled();
  });
});

describe('después de borrar', () => {
  it('el foco va a la lista: el botón que abrió el diálogo ya no está', async () => {
    render(<Host initial={[makeMessage(1), makeMessage(2)]} />);
    const button = screen.getAllByRole('button', { name: /^Eliminar mensaje de/ })[0];
    button.focus();
    fireEvent.click(button);
    await act(async () => { confirm(); });

    expect(document.getElementById('msg-list')).toHaveFocus();
  });

  it('también después de un lote, y el aviso de uno solo va en singular', async () => {
    trash.mockRejectedValueOnce(new Error('500'));
    render(<Host initial={[makeMessage(1), makeMessage(2)]} />);
    fireEvent.click(box(1));
    fireEvent.click(box(2));
    bulk()!.focus();
    fireEvent.click(bulk()!);
    await act(async () => { confirm(); });

    expect(screen.getByText('No se pudo con 1 mensaje: queda marcado')).toBeInTheDocument();
    expect(document.getElementById('msg-list')).toHaveFocus();
  });
});

describe('panel de detalle', () => {
  it('una respuesta tardía no reemplaza al mensaje que se abrió después', async () => {
    let finishFirst = () => {};
    read.mockImplementationOnce(() => new Promise<void>(r => { finishFirst = r; }));
    render(<Host initial={[makeMessage(1, { status: 'unread' }), makeMessage(2)]} />);

    fireEvent.click(screen.getByText('Remitente 1'));
    fireEvent.click(screen.getByText('Remitente 2'));
    await act(async () => { finishFirst(); });

    expect(screen.getByText(makeMessage(2).message)).toBeInTheDocument();
    expect(screen.queryByText(makeMessage(1).message)).not.toBeInTheDocument();
  });
});
