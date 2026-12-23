/** Sin respuesta de la API, ninguna parte del sitio afirma disponibilidad. */

import { describe, it, expect, vi } from 'vitest';
import { act, render } from '@testing-library/react';

vi.mock('../../motion/hooks/useReducedMotion', () => ({ useReducedMotion: () => true }));
vi.mock('../../api/status', () => ({ getWorkStatus: vi.fn() }));

import { getWorkStatus } from '../../api/status';
import { WorkStatusProvider } from '../WorkStatusProvider';
import { ToastProvider } from '../../components/Toast/Toast';
import { RegBar } from '../../components/RegBar/RegBar';
import { HeroSection } from '../../components/sections/HeroSection/HeroSection';
import { Footer } from '../../components/Footer/Footer';

async function pageText() {
  const { container } = render(
    <ToastProvider><WorkStatusProvider><RegBar /><HeroSection /><Footer /></WorkStatusProvider></ToastProvider>,
  );
  await act(async () => { await new Promise(r => setTimeout(r, 5)); });
  return container.textContent!;
}

const AVAILABLE = /open to work|disponible para freelance/i;

describe('estado laboral desconocido', () => {
  it('con la API caída', async () => {
    vi.mocked(getWorkStatus).mockRejectedValue(new Error('red caída'));
    expect(await pageText()).not.toMatch(AVAILABLE);
  });

  it('mientras se espera la respuesta', async () => {
    vi.mocked(getWorkStatus).mockReturnValue(new Promise(() => {}));
    expect(await pageText()).not.toMatch(AVAILABLE);
  });

  it('el pie dice lo mismo que la portada', async () => {
    vi.mocked(getWorkStatus).mockResolvedValue({ status: 'occupied' });
    const text = await pageText();
    expect(text).not.toMatch(AVAILABLE);
    expect(text).toMatch(/No disponible por ahora\./);
  });
});
