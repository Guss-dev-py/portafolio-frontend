/** Sección «cv» de Ajustes: subir, publicar uno viejo, descargar y eliminar. */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { LazyMotion, domMax } from 'framer-motion';
import { ApiError } from '../../../../api/client';
import type { Cv } from '../../../../api/cv';

vi.mock('../../../../api/cv', async original => ({
  ...(await original<typeof import('../../../../api/cv')>()),
  getCvHistory: vi.fn(),
  uploadCv: vi.fn(),
  publishCv: vi.fn(),
  deleteCv: vi.fn(),
  downloadCv: vi.fn(),
}));

import * as api from '../../../../api/cv';
import { ToastProvider } from '../../../../components/Toast/Toast';
import { CvSection } from '../CvSection';

const NEW: Cv = { id: 'nuevo', filename: 'CV 2026.pdf', sizeBytes: 63_000, isCurrent: true, createdAt: '2026-12-24T04:30:00.000Z' };
const OLD: Cv = { id: 'viejo', filename: 'CV 2025.pdf', sizeBytes: 2_400_000, isCurrent: false, createdAt: '2025-03-01T15:00:00.000Z' };

const pdf = (name = 'Currículum.pdf', type = 'application/pdf') => new File(['%PDF-1.7'], name, { type });
const input = () => document.querySelector<HTMLInputElement>('input[type="file"]')!;
const pick = (file: File) => fireEvent.change(input(), { target: { files: [file] } });
const row = (name: string) => screen.getByText(name, { selector: 'li *' }).closest('li')!;
const notice = (text: RegExp) => within(screen.getByRole('status')).findByText(text);
const uploadButton = () => screen.getByRole('button', { name: /^Subi/ });

/** Lo que tiene guardado el servidor: la pantalla lo vuelve a pedir después de cada cambio. */
let server: Cv[] = [];
const publishIn = (cvs: Cv[], id: string) => cvs.map(cv => ({ ...cv, isCurrent: cv.id === id }));

async function show(history: Cv[]) {
  server = history;
  render(
    <LazyMotion features={domMax} strict>
      <ToastProvider><CvSection /></ToastProvider>
    </LazyMotion>,
  );
  await waitFor(() => expect(screen.queryByText(/Cargando/)).not.toBeInTheDocument());
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.getCvHistory).mockImplementation(async () => server);
  vi.mocked(api.uploadCv).mockImplementation(async file => {
    const created: Cv = { ...NEW, id: `subido-${server.length}`, filename: file.name };
    server = [created, ...publishIn(server, '')];
    return created;
  });
  vi.mocked(api.publishCv).mockImplementation(async id => {
    server = publishIn(server, id);
    return server.find(cv => cv.id === id)!;
  });
  vi.mocked(api.deleteCv).mockImplementation(async id => { server = server.filter(cv => cv.id !== id); });
});
afterEach(() => vi.unstubAllGlobals());

describe('historial', () => {
  it('muestra cada CV con su fecha y su tamaño, y marca solo el publicado', async () => {
    await show([NEW, OLD]);
    expect(row('CV 2026.pdf')).toHaveTextContent(/PUBLICADO/);
    expect(row('CV 2026.pdf')).toHaveTextContent(/24\/12\/2026/);
    expect(row('CV 2026.pdf')).toHaveTextContent('62 KB');
    expect(row('CV 2025.pdf')).not.toHaveTextContent(/PUBLICADO/);
    expect(row('CV 2025.pdf')).toHaveTextContent('2,3 MB');
  });

  it('el publicado se ve en el sitio y no ofrece publicarlo ni eliminarlo', async () => {
    await show([NEW, OLD]);
    const current = within(row('CV 2026.pdf'));
    expect(current.getByRole('link', { name: /Ver en el sitio/ })).toHaveAttribute('href', '/cv.pdf');
    expect(current.queryByRole('button', { name: /Publicar|Eliminar/ })).not.toBeInTheDocument();
  });

  it('sin nada subido dice qué CV se ve hoy', async () => {
    await show([]);
    expect(screen.getByText(/todavía no subiste ninguno/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /original/ })).toHaveAttribute('href', '/cv.pdf');
  });

  it('si no carga, lo dice y deja reintentar', async () => {
    vi.mocked(api.getCvHistory).mockRejectedValueOnce(new ApiError(0, 'No se pudo conectar'));
    render(<LazyMotion features={domMax} strict><ToastProvider><CvSection /></ToastProvider></LazyMotion>);
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo conectar');
    expect(screen.queryByText(/todavía no subiste/i)).not.toBeInTheDocument();

    server = [NEW];
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('CV 2026.pdf')).toBeInTheDocument();
  });
});

describe('subir', () => {
  it('el nuevo queda primero y publicado, y el anterior pasa al historial', async () => {
    await show([NEW]);
    pick(pdf());
    expect(await screen.findByText('Currículum.pdf', { selector: 'li *' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').map(li => /PUBLICADO/.test(li.textContent!))).toEqual([true, false]);
    expect(uploadButton()).toHaveFocus();
  });

  it('mientras sube no se puede tocar nada más', async () => {
    await show([NEW, OLD]);
    let finish!: (cv: Cv) => void;
    vi.mocked(api.uploadCv).mockReturnValue(new Promise(resolve => { finish = resolve; }));
    pick(pdf());
    await waitFor(() => expect(uploadButton()).toHaveTextContent('Subiendo'));
    screen.getAllByRole('button').forEach(b => expect(b).toBeDisabled());
    finish({ ...NEW, id: 'otro', filename: 'Currículum.pdf' });
    await waitFor(() => expect(uploadButton()).toBeEnabled());
  });

  it.each([
    ['no es un PDF', pdf('foto.png', 'image/png'), /ser un PDF/],
    ['pesa de más', Object.defineProperty(pdf(), 'size', { value: 5 * 1024 * 1024 + 1 }), /5 MB/],
  ])('si %s avisa sin mandarlo', async (_, file, message) => {
    await show([]);
    pick(file);
    expect(await notice(message)).toBeInTheDocument();
    expect(api.uploadCv).not.toHaveBeenCalled();
  });

  it('si el servidor lo rechaza dice por qué y no cambia la lista', async () => {
    await show([NEW]);
    vi.mocked(api.uploadCv).mockRejectedValue(new ApiError(400, 'El archivo está dañado.'));
    pick(pdf());
    expect(await screen.findByText(/El archivo está dañado/)).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(uploadButton()).toBeEnabled();
  });

  it('elegir el mismo archivo después de un error lo vuelve a intentar', async () => {
    await show([]);
    pick(pdf('foto.png', 'image/png'));
    expect(await notice(/ser un PDF/)).toBeInTheDocument();
    expect(input().value).toBe('');
  });

  it('si el historial no había cargado, después de subir aparece completo y sin el error', async () => {
    vi.mocked(api.getCvHistory).mockRejectedValueOnce(new ApiError(0, 'No se pudo conectar'));
    await show([OLD]);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    pick(pdf());
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(2));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('si se corta la respuesta, muestra lo que quedó guardado y no asegura que falló', async () => {
    await show([NEW]);
    vi.mocked(api.uploadCv).mockImplementation(async file => {
      server = [{ ...NEW, id: 'guardado', filename: file.name }, ...publishIn(server, '')];
      throw new ApiError(0, 'No se pudo conectar');
    });
    pick(pdf());
    expect(await notice(/antes de repetirlo/)).toBeInTheDocument();
    await waitFor(() => expect(row('Currículum.pdf')).toHaveTextContent(/PUBLICADO/));
    expect(within(screen.getByRole('status')).queryByText(/No se subió/)).not.toBeInTheDocument();
    await waitFor(() => expect(uploadButton()).toHaveFocus());
  });

  it('una lista pedida antes de subir no pisa al recién subido', async () => {
    let answerLate!: (cvs: Cv[]) => void;
    vi.mocked(api.getCvHistory).mockReturnValueOnce(new Promise(resolve => { answerLate = resolve; }));
    server = [OLD];
    render(<LazyMotion features={domMax} strict><ToastProvider><CvSection /></ToastProvider></LazyMotion>);
    pick(pdf());
    await waitFor(() => expect(row('Currículum.pdf')).toHaveTextContent(/PUBLICADO/));
    await act(async () => answerLate([OLD]));
    expect(row('Currículum.pdf')).toHaveTextContent(/PUBLICADO/);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });
});

describe('publicar', () => {
  it('cambia cuál es el publicado y deja el foco en su fila', async () => {
    await show([NEW, OLD]);
    fireEvent.click(screen.getByRole('button', { name: /^Publicar CV 2025\.pdf/ }));
    await waitFor(() => expect(row('CV 2025.pdf')).toHaveTextContent(/PUBLICADO/));
    expect(api.publishCv).toHaveBeenCalledExactlyOnceWith('viejo');
    expect(row('CV 2026.pdf')).not.toHaveTextContent(/PUBLICADO/);
    expect(within(row('CV 2025.pdf')).getByRole('link', { name: /Ver en el sitio/ })).toHaveFocus();
  });

  it('si falla, el foco vuelve al botón que se tocó', async () => {
    await show([NEW, OLD]);
    vi.mocked(api.publishCv).mockRejectedValue(new ApiError(500, 'El servidor tuvo un problema.'));
    const button = screen.getByRole('button', { name: /^Publicar CV 2025\.pdf/ });
    fireEvent.click(button);
    expect(await notice(/tuvo un problema/)).toBeInTheDocument();
    await waitFor(() => expect(button).toHaveFocus());
  });

  it('si ya lo habían eliminado, la fila se va y el foco no se pierde', async () => {
    await show([NEW, OLD]);
    vi.mocked(api.publishCv).mockRejectedValue(new ApiError(404, 'Ese CV ya no está.'));
    server = [NEW];
    fireEvent.click(screen.getByRole('button', { name: /^Publicar CV 2025\.pdf/ }));
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(1));
    await waitFor(() => expect(uploadButton()).toHaveFocus());
  });
});

describe('eliminar', () => {
  const ask = () => fireEvent.click(screen.getByRole('button', { name: /^Eliminar CV 2025\.pdf/ }));
  const confirm = () => fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }));

  it('pide confirmación y nombra cuál', async () => {
    await show([NEW, OLD]);
    ask();
    expect(screen.getByRole('dialog')).toHaveTextContent(/CV 2025\.pdf.*01\/03\/2025/);
    expect(api.deleteCv).not.toHaveBeenCalled();
  });

  it('saca solo ese y no pierde el foco', async () => {
    await show([NEW, OLD]);
    ask();
    confirm();
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(1));
    expect(api.deleteCv).toHaveBeenCalledExactlyOnceWith('viejo');
    await waitFor(() => expect(uploadButton()).toHaveFocus());
  });

  it('si falla, el foco vuelve a su botón', async () => {
    await show([NEW, OLD]);
    vi.mocked(api.deleteCv).mockRejectedValue(new ApiError(500, 'El servidor tuvo un problema.'));
    ask();
    confirm();
    expect(await notice(/tuvo un problema/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: /^Eliminar CV 2025\.pdf/ })).toHaveFocus());
  });

  it('si lo publicaron desde otra pestaña, avisa y trae la lista de nuevo', async () => {
    await show([NEW, OLD]);
    vi.mocked(api.deleteCv).mockRejectedValue(new ApiError(409, 'Es el CV publicado. Publicá otro antes de eliminarlo.'));
    server = publishIn(server, 'viejo');
    ask();
    confirm();
    expect(await notice(/Publicá otro antes/)).toBeInTheDocument();
    await waitFor(() => expect(row('CV 2025.pdf')).toHaveTextContent(/PUBLICADO/));
  });
});

describe('descargar', () => {
  it('baja el archivo con su nombre', async () => {
    await show([NEW, OLD]);
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:cv'), revokeObjectURL: vi.fn() }));
    const saved: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      saved.push(`${this.download} ${this.href}`);
    });
    vi.mocked(api.downloadCv).mockResolvedValue(new Blob(['%PDF-']));
    fireEvent.click(screen.getByRole('button', { name: /^Descargar CV 2025\.pdf/ }));
    await waitFor(() => expect(saved).toEqual(['CV 2025.pdf blob:cv']));
  });
});
