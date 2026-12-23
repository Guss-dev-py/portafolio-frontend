/** Lista y detalle de mensajes con teclado, lector de pantalla y teléfono. */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { Message } from '../../../types';
import { AdminContext, type AdminContextValue } from '../adminContext';
import { ToastProvider } from '../../../components/Toast/Toast';
import MessagesPage from '../MessagesPage';

const message = (i: number, over: Partial<Message> = {}): Message => ({
  id: `00000000-0000-0000-0000-00000000000${i}`, name: `Remitente ${i}`, email: `r${i}@example.com`,
  message: `Texto ${i}`, status: 'read', createdAt: new Date().toISOString(), deletedAt: null, ...over,
});
const scrolled: Element[] = [];
let narrow = false;

beforeEach(() => {
  scrolled.length = 0; narrow = false;
  Element.prototype.scrollIntoView = function () { scrolled.push(this); };
  vi.stubGlobal('matchMedia', () => ({ matches: narrow, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
});
afterEach(() => { vi.unstubAllGlobals(); });

const renderPage = (messages: Message[]) => render(
  <ToastProvider><AdminContext value={{
    searchRef: { current: null }, requestOpenForm: vi.fn(), setOpenFormHandler: vi.fn(),
    projectsApi: {} as AdminContextValue['projectsApi'],
    messagesApi: { messages, loading: false, error: null, unreadCount: 0, readMessage: vi.fn(async () => messages[0]), restore: vi.fn(), removeMessage: vi.fn(), purgeMessage: vi.fn() } as unknown as AdminContextValue['messagesApi'],
  }}><MessagesPage /></AdminContext></ToastProvider>,
);
const open = (i: number) => screen.getByRole('button', { name: new RegExp(`^Remitente ${i}`) });

describe('MessagesPage · accesibilidad', () => {
  it('ningún control vive adentro de otro', () => {
    const { container } = renderPage([message(1), message(2)]);
    expect(container.querySelectorAll('button button, button input, [role="button"] button, [role="button"] input')).toHaveLength(0);
  });

  it('el nombre abre el mensaje y dice si está sin leer', async () => {
    renderPage([message(1, { status: 'unread' }), message(2)]);
    expect(open(1)).toHaveAccessibleName('Remitente 1, no leído');
    await act(async () => { fireEvent.click(open(2)); });
    expect(open(2)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Texto 2')).toBeInTheDocument();
  });

  it('en el teléfono lleva al mensaje, que queda debajo de la lista, y permite volver', async () => {
    narrow = true;
    renderPage([message(1), message(2)]);
    await act(async () => { fireEvent.click(open(2)); });
    const detail = screen.getByRole('region', { name: 'Mensaje de Remitente 2' });
    expect(scrolled).toContain(detail);
    expect(detail).toHaveFocus();

    fireEvent.click(within(detail).getByRole('button', { name: /Volver a la lista/ }));
    expect(open(2)).toHaveFocus();
  });

  it('en escritorio el foco se queda en la lista', async () => {
    renderPage([message(1)]);
    open(1).focus();
    await act(async () => { fireEvent.click(open(1)); });
    expect(open(1)).toHaveFocus();
    expect(scrolled).toHaveLength(0);
  });
});
