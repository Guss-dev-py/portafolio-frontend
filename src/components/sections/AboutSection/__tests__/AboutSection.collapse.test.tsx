/** En el teléfono, los recuadros de «Sobre mí» se pliegan; en pantallas grandes están siempre abiertos. */

import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { AboutSection } from '../AboutSection';

const screenIs = (phone: boolean) =>
  vi.stubGlobal('matchMedia', () => ({ matches: phone, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
const block = (name: RegExp) => screen.getByRole('button', { name });
const content = (button: HTMLElement) => document.getElementById(button.getAttribute('aria-controls')!)!;

const BLOCKS = [
  [/educación/, /Top 16%/],
  [/stack/, /PostgreSQL/],
  [/sectores de interés/, /FinTech/],
] as const;

describe('AboutSection · recuadros plegables', () => {
  it.each(BLOCKS)('en el teléfono %s arranca plegado y se abre y se cierra al tocarlo', (name, text) => {
    screenIs(true);
    render(<AboutSection />);
    const button = block(name);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(content(button)).toHaveAttribute('inert');

    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(content(button)).not.toHaveAttribute('inert');
    expect(content(button).textContent).toMatch(text);

    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(content(button)).toHaveAttribute('inert');
  });

  it('abrir uno no abre los otros', () => {
    screenIs(true);
    render(<AboutSection />);
    fireEvent.click(block(/stack/));
    expect(block(/educación/)).toHaveAttribute('aria-expanded', 'false');
    expect(block(/sectores/)).toHaveAttribute('aria-expanded', 'false');
  });

  it('plegado, el contenido sigue en la página para los buscadores', () => {
    screenIs(true);
    const { container } = render(<AboutSection />);
    expect(container).toHaveTextContent('Ingeniería Informática');
    expect(container).toHaveTextContent('verificar en POK');
  });

  it('en pantallas grandes no hay botones y todo está a la vista', () => {
    screenIs(false);
    const { container } = render(<AboutSection />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(container.querySelector('[inert]')).toBeNull();
  });
});
