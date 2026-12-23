/** Formulario de proyecto: foco, errores en su campo y detalle desplegable. */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { Project } from '../../../../types';
import { ApiError } from '../../../../api/client';
import { AdminContext, type AdminContextValue } from '../../adminContext';
import { ToastProvider } from '../../../../components/Toast/Toast';

vi.mock('../../../../api/projects', async (importOriginal) => ({ ...(await importOriginal<object>()), uploadImage: vi.fn() }));
import { uploadImage } from '../../../../api/projects';
import ProjectsPage from '../../ProjectsPage';

const project: Project = {
  id: 'p1', name: 'Uno', description: 'Desc', technologies: ['React'], url: 'https://example.com',
  repoUrl: '', imageUrl: '', imageAlt: '', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
  problem: 'Vendía por WhatsApp.', decisions: ['Una', 'Dos'],
  screenshots: [{ url: '/api/uploads/uno-abc.webp', alt: 'Catálogo', caption: '', kind: 'desktop' }],
};
const addProject = vi.fn(); const editProject = vi.fn(); const removeProject = vi.fn();

beforeEach(() => {
  sessionStorage.clear(); vi.clearAllMocks();
  addProject.mockResolvedValue(project); editProject.mockResolvedValue(project); removeProject.mockResolvedValue(undefined);
  Element.prototype.scrollIntoView = vi.fn();
});

const page = (projects: Project[]) => (
  <ToastProvider><AdminContext value={{
    searchRef: { current: null }, requestOpenForm: vi.fn(), setOpenFormHandler: vi.fn(),
    projectsApi: { projects, loading: false, error: null, refetch: vi.fn(), addProject, editProject, removeProject, reorder: vi.fn() } as unknown as AdminContextValue['projectsApi'],
    messagesApi: {} as AdminContextValue['messagesApi'],
  }}><ProjectsPage /></AdminContext></ToastProvider>
);
const create = () => { render(page([])); fireEvent.click(screen.getByRole('button', { name: '+ Nuevo proyecto [n]' })); };
const edit = () => { render(page([project])); fireEvent.click(screen.getByRole('button', { name: 'Editar' })); };
const type = (label: RegExp | string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const save = () => act(async () => { fireEvent.submit(document.querySelector('form')!); });
const captures = () => screen.getByRole('group', { name: /CAPTURAS/ });

describe('foco', () => {
  it('uno nuevo arranca en el nombre', () => {
    create();
    expect(screen.getByLabelText('NOMBRE *')).toHaveFocus();
  });

  it('al editar lleva a la ficha, que en el teléfono abre fuera de la vista', () => {
    edit();
    const heading = screen.getByRole('heading', { name: /editando: Uno/ });
    expect(heading).toHaveFocus();
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });

  it('después de borrar queda en el título de la página, no perdido', async () => {
    const { rerender } = render(<main>{page([project])}</main>);
    removeProject.mockImplementation(async () => { rerender(<main>{page([])}</main>); });
    const button = screen.getByRole('button', { name: 'Eliminar' });
    button.focus(); fireEvent.click(button);
    await act(async () => { fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' })); });
    expect(screen.getByRole('heading', { name: 'Proyectos' })).toHaveFocus();
  });
});

describe('errores', () => {
  it('van asociados a su campo y el foco va al primero', async () => {
    create(); await save();
    const name = screen.getByLabelText('NOMBRE *');
    expect(name).toHaveAccessibleDescription('El nombre es requerido');
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(name).toHaveFocus();
  });

  it('los del servidor también, aunque apunten a un elemento de una lista', async () => {
    editProject.mockRejectedValue(new ApiError(400, 'x', { 'decisions.1': 'Cada decisión puede tener hasta 300 caracteres' }));
    edit(); await save();
    expect(screen.getByLabelText(/DECISIONES/)).toHaveAccessibleDescription(/300 caracteres/);
    expect(screen.getByLabelText(/DECISIONES/)).toHaveFocus();
  });

  it('el de las capturas recibe el foco aunque ya no haya campo para subir otra', async () => {
    const screenshots = [1, 2, 3, 4].map(n => ({ url: `/api/uploads/uno-${n}.webp`, alt: 'Algo', caption: '', kind: 'desktop' as const }));
    editProject.mockRejectedValue(new ApiError(400, 'x', { 'screenshots.0.url': 'La captura tiene que ser una imagen subida' }));
    render(page([{ ...project, screenshots }]));
    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    await save();
    expect(captures()).toHaveFocus();
    expect(captures()).toHaveAccessibleDescription('La captura tiene que ser una imagen subida');
  });

  it('un fallo general lleva al aviso, que queda arriba y lejos del botón de guardar', async () => {
    editProject.mockRejectedValue(new ApiError(500, 'Error interno del servidor'));
    edit(); await save();
    expect(screen.getByRole('alert')).toHaveTextContent('Error interno del servidor');
    expect(screen.getByRole('alert')).toHaveFocus();
  });

  it('un error de un campo que no está en el formulario se ve igual', async () => {
    editProject.mockRejectedValue(new ApiError(400, 'Algo raro', { otro: 'Algo raro' }));
    edit(); await save();
    expect(screen.getByRole('alert')).toHaveTextContent('Algo raro');
  });

  it.each([
    ['NOMBRE *', 'a'.repeat(101), /100/],
    ['DESCRIPCIÓN *', 'a'.repeat(501), /500/],
    [/PROBLEMA/, 'a'.repeat(601), /600/],
    [/DECISIONES/, 'a\nb\nc\nd\ne\nf\ng', /6/],
  ])('%s avisa el tope antes de mandar', async (label, value, limit) => {
    edit(); type(label, value); await save();
    expect(editProject).not.toHaveBeenCalled();
    expect(screen.getByLabelText(label)).toHaveAccessibleDescription(limit);
  });
});

describe('contenido', () => {
  it('las tecnologías repetidas cuentan una vez', async () => {
    edit(); type(/TECNOLOGÍAS/, 'React, Node, react , Node'); await save();
    expect(editProject.mock.calls[0][1].technologies).toEqual(['React', 'Node']);
  });

  it('el detalle se carga y se guarda: una decisión por renglón', async () => {
    edit();
    expect(screen.getByLabelText(/PROBLEMA/)).toHaveValue('Vendía por WhatsApp.');
    expect(screen.getByLabelText(/DECISIONES/)).toHaveValue('Una\nDos');
    type(/DECISIONES/, 'Una\n\n  Tres \n'); await save();
    expect(editProject.mock.calls[0][1]).toMatchObject({
      problem: 'Vendía por WhatsApp.', decisions: ['Una', 'Tres'], screenshots: project.screenshots,
    });
  });

  it('una captura se sube, se describe y se puede quitar', async () => {
    vi.mocked(uploadImage).mockResolvedValue({ url: '/api/uploads/uno-def.webp' });
    edit();
    await act(async () => {
      fireEvent.change(within(captures()).getByLabelText(/SUBIR CAPTURA/), { target: { files: [new File(['x'], 'x.png', { type: 'image/png' })] } });
    });
    await save();
    expect(editProject).not.toHaveBeenCalled();
    const alt = within(captures()).getAllByLabelText(/QUÉ SE VE/)[1];
    expect(alt).toHaveAccessibleDescription(/Describí la captura/);
    expect(alt).toHaveFocus();

    fireEvent.change(alt, { target: { value: 'Carrito en el teléfono' } });
    fireEvent.change(within(captures()).getAllByLabelText('TIPO')[1], { target: { value: 'phone' } });
    fireEvent.click(within(captures()).getByRole('button', { name: 'Quitar captura 1' }));
    await save();
    expect(editProject.mock.calls[0][1].screenshots).toEqual([
      { url: '/api/uploads/uno-def.webp', alt: 'Carrito en el teléfono', caption: '', kind: 'phone' },
    ]);
  });

  it('con cuatro capturas no se puede sumar otra', () => {
    render(page([{ ...project, screenshots: Array.from({ length: 4 }, (_, i) => ({ ...project.screenshots![0], url: `/api/uploads/u-${i}.webp` })) }]));
    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    expect(within(captures()).queryByLabelText(/SUBIR CAPTURA/)).not.toBeInTheDocument();
  });
});
