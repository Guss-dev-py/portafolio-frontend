import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('../../../../motion/hooks/useReducedMotion', () => ({ useReducedMotion: () => true }));
vi.mock('../../../../hooks/useProjects', () => ({ useProjects: vi.fn() }));
import { useProjects } from '../../../../hooks/useProjects';
import type { Project } from '../../../../types';
import { ProjectsSection } from '../ProjectsSection';

const project: Project = {
  id: 'p1', name: 'Uno', description: 'Desc', technologies: ['A', 'B', 'C', 'D', 'E'],
  url: 'https://example.com', repoUrl: '', imageUrl: '', imageAlt: '',
  createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
};
const state = (over: object) => vi.mocked(useProjects).mockReturnValue(
  { projects: [], loading: false, error: null, refetch: vi.fn(), ...over } as unknown as ReturnType<typeof useProjects>,
);

beforeEach(() => { vi.clearAllMocks(); });

describe('ProjectsSection · estados', () => {
  it.each([['cargando', { loading: true }], ['con error', { error: 'x' }], ['vacío', {}]])(
    '%s no cierra un listado de cero registros', (_, over) => {
      state(over);
      render(<ProjectsSection />);
      expect(screen.queryByText(/FIN DEL LISTADO/)).not.toBeInTheDocument();
    },
  );

  it('con datos cierra el listado', () => {
    state({ projects: [project] });
    render(<ProjectsSection />);
    expect(screen.getByText(/FIN DEL LISTADO · 1 REGISTRO ───/)).toBeInTheDocument();
  });

  it('al desplegar las tecnologías con el teclado, el foco va a la primera nueva', () => {
    state({ projects: [project] });
    render(<ProjectsSection />);
    fireEvent.click(screen.getByRole('button', { name: /2 tecnologías más/ }));
    expect(screen.getByText('D')).toHaveFocus();
  });
});
