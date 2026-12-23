/** En el teléfono la bio arranca con el primer párrafo; el texto está siempre en la página. */

import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('../../../../motion/hooks/useReducedMotion', () => ({ useReducedMotion: () => true }));
import { AboutSection } from '../AboutSection';

const second = () => screen.getByText(/Actualmente curso el segundo año/).closest('p')!;

describe('AboutSection · seguir leyendo', () => {
  it('muestra el resto, se va y deja el foco donde sigue la lectura', () => {
    const { container } = render(<AboutSection />);
    const button = screen.getByRole('button', { name: /Seguir leyendo/ });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(container.querySelector(`#${button.getAttribute('aria-controls')}`)).toContainElement(second());

    fireEvent.click(button);

    expect(screen.queryByRole('button', { name: /Seguir leyendo/ })).not.toBeInTheDocument();
    expect(second()).toHaveFocus();
  });
});
