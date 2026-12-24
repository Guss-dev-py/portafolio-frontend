/** En el teléfono la bio arranca con el primer párrafo; el texto está siempre en la página. */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('../../../../motion/hooks/useReducedMotion', () => ({ useReducedMotion: () => true }));
import { AboutSection } from '../AboutSection';

const second = () => screen.getByText(/Actualmente curso el segundo año/).closest('p')!;

describe('AboutSection · seguir leyendo', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  });

  it('muestra el resto, se va y deja el foco donde sigue la lectura', () => {
    const { container } = render(<AboutSection />);
    const button = screen.getByRole('button', { name: /Seguir leyendo/ });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    const rest = container.querySelector(`#${button.getAttribute('aria-controls')}`);
    expect(rest).toContainElement(second());
    expect(rest).toHaveAttribute('inert');

    fireEvent.click(button);

    expect(screen.queryByRole('button', { name: /Seguir leyendo/ })).not.toBeInTheDocument();
    expect(rest).not.toHaveAttribute('inert');
    expect(second()).toHaveFocus();
  });
});
