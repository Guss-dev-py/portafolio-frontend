/**
 * Lo escrito en el formulario de proyecto no se pierde: sobrevive a salir de la
 * página, recargar o que venza la sesión, y nada lo pisa sin preguntar.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import type { Project } from '../../../../types';
import { AdminContext, type AdminContextValue } from '../../adminContext';
import { ToastProvider } from '../../../../components/Toast/Toast';
import { clearDraft } from '../projectDraft';

vi.mock('../../../../api/projects', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  uploadImage: vi.fn(),
}));

import { uploadImage } from '../../../../api/projects';
import ProjectsPage from '../../ProjectsPage';

const project = (i: number) => ({
  id: `p${i}`, name: `Proyecto ${i}`, description: `Descripción ${i}`, technologies: ['React'],
  url: 'https://example.com', repoUrl: '', imageUrl: '', imageAlt: '',
  createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
}) as Project;

let openCreate: (() => void) | null = null;

function renderPage(over: Partial<AdminContextValue['projectsApi']> = {}) {
  const ctx = {
    searchRef: { current: null },
    requestOpenForm: vi.fn(),
    setOpenFormHandler: (fn: (() => void) | null) => { openCreate = fn; },
    projectsApi: {
      projects: [project(1), project(2)], loading: false, error: null, refetch: vi.fn(),
      addProject: vi.fn(async () => project(9)), editProject: vi.fn(async () => project(1)),
      removeProject: vi.fn(async () => {}), reorder: vi.fn(), ...over,
    },
  } as unknown as AdminContextValue;
  return render(<ToastProvider><AdminContext value={ctx}><ProjectsPage /></AdminContext></ToastProvider>);
}

const name = () => screen.getByLabelText('NOMBRE *') as HTMLInputElement;
const type = (value: string) => fireEvent.change(name(), { target: { value } });
const startNew = () => fireEvent.click(screen.getByRole('button', { name: /Nuevo proyecto/ }));
const edit = (i: number) => fireEvent.click(screen.getAllByRole('button', { name: /^Editar/ })[i]);
const discardDialog = () => screen.queryByRole('dialog', { name: 'Descartar cambios' });

function fillNew(value = 'Mi app') {
  type(value);
  fireEvent.change(screen.getByLabelText('DESCRIPCIÓN *'), { target: { value: 'Algo' } });
  fireEvent.change(screen.getByLabelText(/TECNOLOGÍAS \*/), { target: { value: 'React' } });
  fireEvent.change(screen.getByLabelText('URL DEL PROYECTO *'), { target: { value: 'https://a.com' } });
}

beforeEach(() => { vi.clearAllMocks(); clearDraft(); });

describe('nada pisa un formulario con cambios sin preguntar', () => {
  it('Editar otro proyecto pregunta, y recién al confirmar lo abre', () => {
    renderPage();
    edit(0); type('Cambiado');
    edit(1);
    expect(discardDialog()).toBeInTheDocument();
    expect(name().value).toBe('Cambiado');

    fireEvent.click(screen.getByRole('button', { name: 'Descartar' }));
    expect(name().value).toBe('Proyecto 2');
  });

  it('el atajo n también pregunta, y Cancelar deja todo como estaba', () => {
    renderPage();
    startNew(); type('A medio escribir');
    act(() => { openCreate!(); });
    expect(discardDialog()).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: 'Cancelar' }).at(-1)!);
    expect(name().value).toBe('A medio escribir');
  });

  it('sin cambios, abre directo', () => {
    renderPage();
    edit(0); edit(1);
    expect(discardDialog()).not.toBeInTheDocument();
    expect(name().value).toBe('Proyecto 2');
  });
});

describe('borrador', () => {
  it('salir de la página y volver recupera lo escrito y lo avisa', () => {
    const first = renderPage();
    edit(0); type('Cambiado');
    first.unmount();

    renderPage();
    expect(name().value).toBe('Cambiado');
    expect(screen.getByText(/editando: Proyecto 1/)).toBeInTheDocument();
    expect(screen.getByText(/Se recuperó lo que habías escrito/)).toBeInTheDocument();
  });

  it('un formulario sin cambios no deja borrador', () => {
    const first = renderPage();
    edit(0);
    first.unmount();
    renderPage();
    expect(screen.queryByLabelText('NOMBRE *')).not.toBeInTheDocument();
  });

  it('guardar borra el borrador, aunque se salga antes de la respuesta', async () => {
    let finish = () => {};
    const addProject = vi.fn(() => new Promise<Project>(r => { finish = () => r(project(9)); }));
    const first = renderPage({ addProject });
    startNew(); fillNew();
    fireEvent.click(screen.getByRole('button', { name: '↵ Crear proyecto' }));
    first.unmount();
    await act(async () => { finish(); });

    renderPage();
    expect(screen.queryByLabelText('NOMBRE *')).not.toBeInTheDocument();
  });

  it('si guardar falla después de salir, el borrador sigue ahí', async () => {
    let fail = () => {};
    const addProject = vi.fn(() => new Promise<Project>((_, r) => { fail = () => r(new Error('sesión vencida')); }));
    const first = renderPage({ addProject });
    startNew(); fillNew('Importante');
    fireEvent.click(screen.getByRole('button', { name: '↵ Crear proyecto' }));
    first.unmount();
    await act(async () => { fail(); });

    renderPage();
    expect(name().value).toBe('Importante');
  });
});

describe('guardado en curso', () => {
  it('no deja subir imágenes: la respuesta cierra el formulario y se perderían', () => {
    renderPage({ editProject: vi.fn(() => new Promise<Project>(() => {})) });
    edit(0);
    fireEvent.click(screen.getByRole('button', { name: '↵ Guardar cambios' }));
    expect(screen.getByLabelText(/SUBIR IMAGEN/)).toBeDisabled();
    expect(screen.getByLabelText(/SUBIR CAPTURA/)).toBeDisabled();
  });

  it('si falla sin que haya cambios, no deja un borrador para recuperar', async () => {
    const first = renderPage({ editProject: vi.fn(async () => { throw new Error('500'); }) });
    edit(0);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: '↵ Guardar cambios' })); });
    first.unmount();

    renderPage();
    expect(screen.queryByLabelText('NOMBRE *')).not.toBeInTheDocument();
  });
});

describe('respuestas que llegan tarde', () => {
  it('una imagen que termina de subir no se mete en otro proyecto', async () => {
    let finish = () => {};
    vi.mocked(uploadImage).mockReturnValue(new Promise(r => { finish = () => r({ url: '/api/uploads/uno.webp' }); }));
    renderPage();
    edit(0);
    fireEvent.change(screen.getByLabelText(/SUBIR IMAGEN/), { target: { files: [new File(['x'], 'x.png')] } });
    edit(1);
    await act(async () => { finish(); });

    expect((screen.getByLabelText('URL IMAGEN') as HTMLInputElement).value).toBe('');
  });

  it('no deja guardar mientras la imagen se está subiendo', () => {
    vi.mocked(uploadImage).mockReturnValue(new Promise(() => {}));
    renderPage();
    edit(0);
    fireEvent.change(screen.getByLabelText(/SUBIR IMAGEN/), { target: { files: [new File(['x'], 'x.png')] } });
    expect(screen.getByRole('button', { name: /Subiendo imagen/ })).toBeDisabled();
  });

  it('eliminar el proyecto que se está editando cierra su formulario', async () => {
    renderPage();
    edit(0); type('Cambiado');
    fireEvent.click(screen.getAllByRole('button', { name: /^Eliminar/ })[0]);
    await act(async () => {
      fireEvent.click(screen.getByRole('dialog').querySelectorAll('button')[1]);
    });
    await waitFor(() => expect(screen.queryByLabelText('NOMBRE *')).not.toBeInTheDocument());
  });
});
