/**
 * Confirmación de envío: la caja ╔ ENVIADO ╗ es decoración pareja (las tres
 * líneas del mismo ancho, sin sangría que la descentre) y el texto lo dice.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('../../../../motion/hooks/useReducedMotion', () => ({
  useReducedMotion: () => false,
}));
vi.mock('../../../../api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../../api/client')>()),
  apiClient: vi.fn(async () => ({})),
}));

import { WorkStatusContext } from '../../../../hooks/workStatusContext';
import { ContactSection } from '../ContactSection';

describe('ContactSection · envío exitoso', () => {
  it('muestra la caja de ENVIADO pareja y centrable, y el mensaje en texto', async () => {
    const { container } = render(
      <MemoryRouter>
        <WorkStatusContext value={{ status: 'open', loading: false }}><ContactSection /></WorkStatusContext>
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText('NOMBRE'), { target: { value: 'Ana' } });
    fireEvent.change(screen.getByLabelText('EMAIL'), { target: { value: 'ana@example.com' } });
    fireEvent.change(screen.getByLabelText('MENSAJE'), { target: { value: 'Hola, me interesa tu perfil.' } });
    fireEvent.submit(screen.getByLabelText('MENSAJE').closest('form')!);

    expect(await screen.findByText(/Mensaje enviado\. Gracias Ana\./)).toBeInTheDocument();
    const box = container.querySelector('pre')!;
    expect(box).toHaveAttribute('aria-hidden', 'true');
    const lines = box.textContent!.split('\n');
    expect(new Set(lines.map(l => [...l].length)).size).toBe(1);
    expect(lines[0].startsWith('╔')).toBe(true);
  });
});
