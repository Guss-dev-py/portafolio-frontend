/**
 * El certificado del ITBA en "Sobre mí": evidencia verificable, no un adjetivo.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('../../../../motion/hooks/useReducedMotion', () => ({
  useReducedMotion: () => false,
}));

import { AboutSection } from '../AboutSection';
import { itbaCertificate } from '../../../../data/education';

describe('AboutSection · certificado ITBA', () => {
  it('nombra la certificación, quién la emite y la beca', () => {
    render(<AboutSection />);
    expect(screen.getByText('Certificación Avanzada en Full Stack Developer')).toBeInTheDocument();
    expect(screen.getByText(/ITBA · Educación Ejecutiva/)).toBeInTheDocument();
    expect(screen.getByText(/Santander Open Academy/)).toBeInTheDocument();
  });

  it('el enlace de verificación abre POK en otra pestaña sin pasarle window.opener', () => {
    render(<AboutSection />);
    const link = screen.getByRole('link', { name: /verificar.*POK/i });
    expect(link).toHaveAttribute('href', itbaCertificate.verifyUrl);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link.getAttribute('rel')).toMatch(/noopener/);
  });

  it('la miniatura reserva su lugar, carga diferida y enlaza al certificado completo', () => {
    render(<AboutSection />);
    const img = screen.getByAltText(/Certificado del ITBA/);
    expect(img).toHaveAttribute('width');
    expect(img).toHaveAttribute('height');
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img).toHaveAttribute('decoding', 'async');
    expect(img.getAttribute('srcset')).toMatch(/240w.*480w/);
    const full = itbaCertificate.images.at(-1)!;
    expect(img.closest('a')).toHaveAttribute('href', full.src);
  });
});
