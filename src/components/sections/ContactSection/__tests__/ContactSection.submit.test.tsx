/** Lo que pasa entre apretar Enviar y la respuesta. */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, fireEvent } from '@testing-library/react';

vi.mock('../../../../api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../../api/client')>()),
  apiClient: vi.fn(),
}));

import { apiClient, ApiError } from '../../../../api/client';
import type { WorkStatus } from '../../../../api/status';
import { WorkStatusContext } from '../../../../hooks/workStatusContext';
import { ContactSection } from '../ContactSection';

const post = vi.mocked(apiClient);
const field = (label: string) => screen.getByLabelText(label);
const fill = (name = 'Ana', email = 'ana@example.com', message = 'Hola, me interesa tu perfil.') => {
  fireEvent.change(field('NOMBRE'), { target: { value: name } });
  fireEvent.change(field('EMAIL'), { target: { value: email } });
  fireEvent.change(field('MENSAJE'), { target: { value: message } });
};
const submit = () => fireEvent.submit(field('MENSAJE').closest('form')!);
const renderContact = (status: WorkStatus | null = 'open') => render(
  <WorkStatusContext value={{ status, loading: false }}><ContactSection /></WorkStatusContext>,
);

beforeEach(() => { post.mockReset(); });

describe('ContactSection · envío', () => {
  it('Ctrl+Enter repetido manda un solo mensaje', () => {
    post.mockReturnValue(new Promise(() => {}));
    renderContact(); fill();
    submit(); submit(); submit();
    expect(post).toHaveBeenCalledOnce();
  });

  it('después de un fallo se puede reintentar', async () => {
    post.mockRejectedValueOnce(new ApiError(500, 'x')).mockResolvedValueOnce({});
    renderContact(); fill();
    await act(async () => { submit(); });
    await act(async () => { submit(); });
    expect(post).toHaveBeenCalledTimes(2);
  });

  it('manda los datos sin espacios de más', async () => {
    post.mockResolvedValue({});
    renderContact(); fill('  Ana ', ' ana@example.com ', '  Hola, me interesa tu perfil. ');
    await act(async () => { submit(); });
    expect(JSON.parse(post.mock.calls[0][1]!.body as string)).toEqual({
      name: 'Ana', email: 'ana@example.com', message: 'Hola, me interesa tu perfil.',
    });
  });

  it('un mensaje de puros espacios no pasa', () => {
    renderContact(); fill('Ana', 'ana@example.com', ' '.repeat(20));
    submit();
    expect(post).not.toHaveBeenCalled();
    expect(field('MENSAJE')).toHaveAttribute('aria-invalid', 'true');
  });

  it.each([
    ['NOMBRE', () => fill('a'.repeat(101)), /100/],
    ['EMAIL', () => fill('Ana', `${'a'.repeat(250)}@b.com`), /255/],
    ['MENSAJE', () => fill('Ana', 'ana@example.com', 'a'.repeat(2001)), /2000/],
  ])('%s pasado del tope lo dice sin ir al servidor', (label, type, limit) => {
    renderContact(); type(); submit();
    expect(post).not.toHaveBeenCalled();
    expect(field(label)).toHaveAccessibleDescription(expect.stringMatching(limit));
    expect(field(label)).toHaveFocus();
  });

  it('un error de validación del servidor aparece en su campo', async () => {
    post.mockRejectedValue(new ApiError(400, 'Ese email no es válido.', { email: 'Ese email no es válido' }));
    renderContact(); fill();
    await act(async () => { submit(); });
    expect(field('EMAIL')).toHaveAccessibleDescription('Ese email no es válido');
    expect(field('EMAIL')).toHaveFocus();
  });

  it('el contador muestra cuánto queda del máximo', () => {
    renderContact(); fill('Ana', 'a@b.co', 'a'.repeat(40));
    expect(screen.getByText('40 / 2000')).toBeInTheDocument();
  });

  it('«Enviar otro» deja el foco en el nombre', async () => {
    post.mockResolvedValue({});
    renderContact(); fill();
    await act(async () => { submit(); });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar otro' }));
    expect(field('NOMBRE')).toHaveFocus();
    expect(field('NOMBRE')).toHaveValue('');
  });

  it('promete respuesta en 24 h solo si está disponible', () => {
    const { unmount } = renderContact('open');
    expect(screen.getByText(/menos de 24h/)).toBeInTheDocument();
    unmount();
    renderContact('working');
    expect(screen.queryByText(/menos de 24h/)).not.toBeInTheDocument();
  });
});
