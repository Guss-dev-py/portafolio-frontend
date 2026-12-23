/** Acciones de cada proyecto y su detalle desplegable. */

import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { Project } from '../../../../types';

vi.mock('../../../../hooks/useProjects', () => ({ useProjects: vi.fn() }));
import { useProjects } from '../../../../hooks/useProjects';
import { ProjectsSection } from '../ProjectsSection';

const project = (over: Partial<Project> = {}): Project => ({
  id: 'p1', name: 'Uno', description: 'Desc', technologies: ['React'], url: 'https://uno.example.com',
  repoUrl: '', imageUrl: '', imageAlt: '', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
  ...over,
});
const detail = {
  problem: 'Vendía por WhatsApp.',
  decisions: ['Una', 'Dos'],
  screenshots: [
    { url: '/api/uploads/uno-a.webp', alt: 'Catálogo en escritorio', caption: 'Catálogo', kind: 'desktop' as const },
    { url: '/api/uploads/uno-b.webp', alt: 'Catálogo en el teléfono', caption: '', kind: 'phone' as const },
  ],
};
const show = (...projects: Project[]) => {
  vi.mocked(useProjects).mockReturnValue({ projects, loading: false, error: null, refetch: vi.fn() } as unknown as ReturnType<typeof useProjects>);
  return render(<ProjectsSection />);
};
const link = (name: RegExp) => screen.queryByRole('link', { name });
const toggle = () => screen.getByRole('button', { name: /detalle/i });
const panel = () => screen.queryByRole('region', { name: 'Detalle de Uno' });

describe('acciones', () => {
  it('con sitio y repositorio ofrece los dos', () => {
    show(project({ repoUrl: 'https://github.com/x/uno' }));
    expect(link(/^Ver el sitio de Uno/)).toHaveAttribute('href', 'https://uno.example.com');
    expect(link(/^Ver el código de Uno/)).toHaveAttribute('href', 'https://github.com/x/uno');
    expect(link(/^Ver el código de Uno/)).toHaveAttribute('target', '_blank');
    expect(link(/^Ver el código de Uno/)).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it.each(['https://github.com/x/uno', ''])('si la dirección es un repositorio no la llama sitio (repo: %j)', (repoUrl) => {
    show(project({ url: 'https://github.com/x/uno', repoUrl }));
    expect(link(/Ver el sitio/)).toBeNull();
    expect(screen.getAllByRole('link', { name: /^Ver el código de Uno/ })).toHaveLength(1);
  });

  it('con dos repositorios distintos nombra a cada uno', () => {
    show(project({ url: 'https://github.com/x/uno-front/', repoUrl: 'https://github.com/x/uno-back.git' }));
    expect(link(/^Ver uno-front de Uno/)).toHaveAttribute('href', 'https://github.com/x/uno-front/');
    expect(link(/^Ver uno-back de Uno/)).toHaveAttribute('href', 'https://github.com/x/uno-back.git');
  });

  it('el mismo repositorio escrito de dos formas es un solo botón', () => {
    show(project({ url: 'https://github.com/x/uno/', repoUrl: 'https://www.github.com/X/Uno.git' }));
    expect(screen.getAllByRole('link', { name: /^Ver el código de Uno/ })).toHaveLength(1);
  });

  it('dos repositorios con el mismo nombre se distinguen por su dueño', () => {
    show(project({ url: 'https://github.com/ana/uno', repoUrl: 'https://github.com/beto/uno' }));
    expect(link(/^Ver ana\/uno de Uno/)).toHaveAttribute('href', 'https://github.com/ana/uno');
    expect(link(/^Ver beto\/uno de Uno/)).toHaveAttribute('href', 'https://github.com/beto/uno');
  });
});

describe('detalle', () => {
  it.each([
    ['nada cargado', {}],
    ['todo vacío', { problem: '', decisions: [], screenshots: [] }],
  ])('sin detalle (%s) no hay botón', (_, over) => {
    show(project(over));
    expect(screen.queryByRole('button', { name: /detalle/i })).not.toBeInTheDocument();
  });

  it('se abre y se cierra con el mismo botón, sin perder el foco', () => {
    show(project(detail));
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    expect(panel()).toBeNull();

    toggle().focus();
    fireEvent.click(toggle());
    expect(toggle()).toHaveAttribute('aria-expanded', 'true');
    expect(toggle()).toHaveAttribute('aria-controls', panel()!.id);
    expect(toggle()).toHaveFocus();

    fireEvent.click(toggle());
    expect(panel()).toBeNull();
  });

  it('muestra capturas que se abren en grande, el problema y las decisiones numeradas', () => {
    show(project(detail));
    fireEvent.click(toggle());
    const inside = within(panel()!);

    const shot = inside.getByRole('link', { name: /Catálogo en escritorio/ });
    expect(shot).toHaveAttribute('href', expect.stringContaining('/api/uploads/uno-a.webp'));
    expect(shot).toHaveAttribute('target', '_blank');
    expect(inside.getAllByRole('img')).toHaveLength(2);
    expect(inside.getByText('Catálogo')).toBeInTheDocument();
    expect(inside.getByRole('heading', { name: /El problema/ })).toBeInTheDocument();
    expect(inside.getAllByRole('listitem').map(li => li.textContent)).toEqual(['Una', 'Dos']);
  });

  it('lo que falta no deja un título suelto', () => {
    show(project({ decisions: ['Una'] }));
    fireEvent.click(toggle());
    expect(within(panel()!).queryByRole('heading', { name: /El problema/ })).toBeNull();
  });

  it('no queda adentro del enlace que cubre la fila', () => {
    const { container } = show(project(detail));
    fireEvent.click(toggle());
    expect(container.querySelector('[class*="indexRow"]')).not.toContainElement(panel());
  });

  it('cada proyecto se despliega por su cuenta', () => {
    show(project(detail), project({ ...detail, id: 'p2', name: 'Dos' }));
    screen.getAllByRole('button', { name: /detalle/i }).forEach(b => fireEvent.click(b));
    expect(screen.getAllByRole('region', { name: /^Detalle de/ })).toHaveLength(2);
  });
});
