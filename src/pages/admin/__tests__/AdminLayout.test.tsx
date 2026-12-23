/** El layout con las páginas reales: lo que cruza de una a otra. */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LazyMotion, domAnimation } from 'framer-motion';
import { ToastProvider } from '../../../components/Toast/Toast';

vi.mock('../../../api/client', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  apiClient: vi.fn(async (path: string) =>
    (path.startsWith('/api/health') ? { status: 'ok', db: 'ok' } : [])),
}));

import { AdminLayout } from '../AdminLayout';
import ProjectsPage from '../ProjectsPage';

function renderAt(path: string) {
  return render(
    <LazyMotion features={domAnimation}>
      <ToastProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/admin" element={<AdminLayout />}>
              <Route path="projects" element={<ProjectsPage />} />
              <Route path="messages" element={<h1>Mensajes</h1>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </LazyMotion>,
  );
}

beforeEach(() => { sessionStorage.clear(); });

describe('AdminLayout', () => {
  it('n desde otra página lleva a proyectos con el formulario abierto y vacío', async () => {
    renderAt('/admin/messages');
    expect(await screen.findByRole('heading', { name: 'Mensajes' })).toBeInTheDocument();

    fireEvent.keyDown(document.body, { key: 'n' });

    expect(await screen.findByLabelText('NOMBRE *')).toHaveValue('');
  });

  it('g y m lleva a mensajes, y al volver el formulario conserva lo escrito', async () => {
    renderAt('/admin/projects');
    fireEvent.keyDown(document.body, { key: 'n' });
    fireEvent.change(await screen.findByLabelText('NOMBRE *'), { target: { value: 'Sin guardar' } });

    fireEvent.keyDown(document.body, { key: 'g' });
    fireEvent.keyDown(document.body, { key: 'm' });
    expect(await screen.findByRole('heading', { name: 'Mensajes' })).toBeInTheDocument();
    fireEvent.keyDown(document.body, { key: 'g' });
    fireEvent.keyDown(document.body, { key: 'p' });

    expect(await screen.findByLabelText('NOMBRE *')).toHaveValue('Sin guardar');
  });
});
