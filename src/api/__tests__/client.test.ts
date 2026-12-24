/**
 * apiClient: persiste el token renovado que el backend emite en
 * X-Refreshed-Token (sesión deslizante).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => { store[key] = value; },
    removeItem: (key: string) => { delete store[key]; },
    clear: () => { store = {}; },
    get length() { return Object.keys(store).length; },
    key: (i: number) => Object.keys(store)[i] ?? null,
  };
})();
vi.stubGlobal('localStorage', localStorageMock);

import { apiBlob, apiClient } from '../client';

function mockFetch(headers: Record<string, string> = {}, body: unknown = { ok: true }) {
  const response = new Response(JSON.stringify(body), { status: 200, headers });
  const spy = vi.fn().mockResolvedValue(response);
  vi.stubGlobal('fetch', spy);
  return spy;
}

describe('apiClient — sesión deslizante', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
    vi.stubGlobal('localStorage', localStorageMock);
  });

  it('persiste el token de X-Refreshed-Token', async () => {
    localStorage.setItem('token', 'viejo');
    mockFetch({ 'X-Refreshed-Token': 'nuevo-token' });

    await apiClient('/api/projects');

    expect(localStorage.getItem('token')).toBe('nuevo-token');
  });

  it('sin header no toca el token', async () => {
    localStorage.setItem('token', 'viejo');
    mockFetch();

    await apiClient('/api/projects');

    expect(localStorage.getItem('token')).toBe('viejo');
  });
});

describe('apiClient — pedidos sin sesión', () => {
  it('no mandan el token ni cierran la sesión guardada si dan 401', async () => {
    localStorage.setItem('token', 'vigente');
    const spy = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: 'Credenciales inválidas' }), { status: 401 }));
    vi.stubGlobal('fetch', spy);

    await expect(apiClient('/api/auth/login', { method: 'POST', anonymous: true })).rejects.toThrow('Credenciales inválidas');

    expect(spy.mock.calls[0][1].headers).not.toHaveProperty('Authorization');
    expect(localStorage.getItem('token')).toBe('vigente');
  });
});

describe('apiBlob', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
    vi.stubGlobal('localStorage', localStorageMock);
  });

  it('devuelve el archivo tal cual, con la sesión puesta', async () => {
    localStorage.setItem('token', 'abc');
    const spy = vi.fn().mockResolvedValue(new Response('%PDF-1.7', { headers: { 'Content-Type': 'application/pdf' } }));
    vi.stubGlobal('fetch', spy);
    const blob = await apiBlob('/api/cv/1/file');
    expect(await blob.text()).toBe('%PDF-1.7');
    expect(spy.mock.calls[0][1].headers.Authorization).toBe('Bearer abc');
  });

  it('un error llega como ApiError con el mensaje del servidor', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"error":"No existe"}', { status: 404 })));
    await expect(apiBlob('/api/cv/1/file')).rejects.toMatchObject({ status: 404, message: 'No existe' });
  });
});
