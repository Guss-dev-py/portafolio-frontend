/** Carreras de los hooks de datos del panel, con la API falsa a nivel de red. */

import { StrictMode } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { Message, Project } from '../../types';

vi.mock('../../api/messages', () => ({
  getMessages: vi.fn(), markAsRead: vi.fn(), deleteMessage: vi.fn(), purgeMessage: vi.fn(), restoreMessage: vi.fn(),
}));
vi.mock('../../api/projects', () => ({
  getProjects: vi.fn(), createProject: vi.fn(), updateProject: vi.fn(), deleteProject: vi.fn(), reorderProjects: vi.fn(),
}));

import * as messagesApi from '../../api/messages';
import * as projectsApi from '../../api/projects';
import { useMessages } from '../useMessages';
import { useProjects } from '../useProjects';

const message = (id: string, over: Partial<Message> = {}) =>
  ({ id, name: id, email: 'a@b.c', message: 'hola', status: 'unread', createdAt: '', deletedAt: null, ...over }) as Message;
const project = (id: string) => ({ id, name: id }) as Project;

function deferred<T = void>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((a, b) => { resolve = a; reject = b; });
  return { promise, resolve, reject };
}

const abortable = <T,>(value: Promise<T>) => (signal?: AbortSignal) =>
  new Promise<T>((resolve, reject) => {
    signal?.addEventListener('abort', () => reject(new DOMException('cancelado', 'AbortError')));
    value.then(resolve, reject);
  });

beforeEach(() => { vi.resetAllMocks(); });

describe('useMessages', () => {
  it('una carga cancelada no apaga el indicador de la que sigue en curso', async () => {
    const data = deferred<Message[]>();
    vi.mocked(messagesApi.getMessages).mockImplementation(abortable(data.promise));
    const { result } = renderHook(() => useMessages(), { wrapper: StrictMode });

    await act(async () => { await Promise.resolve(); });
    expect(result.current.loading).toBe(true);

    await act(async () => { data.resolve([message('a')]); });
    expect(result.current.loading).toBe(false);
  });

  it('marcar leído con respuesta tardía no saca al mensaje de la papelera', async () => {
    vi.mocked(messagesApi.getMessages).mockResolvedValue([message('a')]);
    const reading = deferred<Message>();
    vi.mocked(messagesApi.markAsRead).mockReturnValue(reading.promise);
    vi.mocked(messagesApi.deleteMessage).mockResolvedValue(undefined);
    const { result } = renderHook(() => useMessages());
    await waitFor(() => expect(result.current.messages).toHaveLength(1));

    let pending!: Promise<unknown>;
    act(() => { pending = result.current.readMessage('a'); });
    await act(async () => { await result.current.removeMessage('a'); });
    await act(async () => { reading.resolve(message('a', { status: 'read' })); await pending; });

    expect(result.current.messages[0].deletedAt).not.toBeNull();
    expect(result.current.messages[0].status).toBe('read');
  });
});

describe('useProjects', () => {
  async function mount(ids: string[]) {
    vi.mocked(projectsApi.getProjects).mockResolvedValue(ids.map(project));
    const view = renderHook(() => useProjects());
    await waitFor(() => expect(view.result.current.projects).toHaveLength(ids.length));
    return view;
  }
  const order = (r: { current: ReturnType<typeof useProjects> }) => r.current.projects.map(p => p.id).join('');

  it('dos cambios de orden seguidos se guardan uno después del otro', async () => {
    const { result } = await mount(['a', 'b', 'c']);
    const first = deferred();
    vi.mocked(projectsApi.reorderProjects).mockReturnValueOnce(first.promise).mockResolvedValue(undefined);

    let both!: Promise<unknown>;
    act(() => { both = Promise.all([result.current.reorder(['b', 'a', 'c']), result.current.reorder(['b', 'c', 'a'])]); });
    await act(async () => { await Promise.resolve(); });
    expect(projectsApi.reorderProjects).toHaveBeenCalledTimes(1);

    await act(async () => { first.resolve(); await both; });
    expect(vi.mocked(projectsApi.reorderProjects).mock.calls.map(c => c[0].join(''))).toEqual(['bac', 'bca']);
    expect(order(result)).toBe('bca');
  });

  it('si el servidor rechaza el orden, muestra el que quedó guardado', async () => {
    const { result } = await mount(['a', 'b', 'c']);
    vi.mocked(projectsApi.reorderProjects).mockRejectedValue(new Error('409'));
    vi.mocked(projectsApi.getProjects).mockResolvedValue(['c', 'a', 'b', 'd'].map(project));

    await act(async () => { await result.current.reorder(['b', 'a', 'c']).catch(() => {}); });

    expect(order(result)).toBe('cabd');
  });
});
