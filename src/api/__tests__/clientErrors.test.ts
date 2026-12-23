/** Todo fallo de la API llega como ApiError, en castellano y con su causa. */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { apiClient, ApiError, SESSION_EXPIRED } from '../client';
import { uploadImage } from '../projects';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
  });
});
afterEach(() => { vi.unstubAllGlobals(); });

const respond = (status: number, body: unknown, headers = {}) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers })));
const fail = (path = '/api/x') => apiClient(path).then(() => { throw new Error('no falló'); }, (e: ApiError) => e);

describe('apiClient — errores', () => {
  it('los errores de validación llegan con su texto y por campo', async () => {
    respond(400, { errors: [{ field: 'email', message: 'Ese email no es válido' }, { field: 'name', message: 'Falta el nombre' }] });
    const err = await fail();
    expect(err).toBeInstanceOf(ApiError);
    expect(err.message).toBe('Ese email no es válido. Falta el nombre.');
    expect(err.fields).toEqual({ email: 'Ese email no es válido', name: 'Falta el nombre' });
  });

  it('una respuesta sin JSON (proxy caído) no muestra "HTTP 502"', async () => {
    respond(502, '<html>Bad Gateway</html>');
    const err = await fail();
    expect(err.status).toBe(502);
    expect(err.message).not.toMatch(/HTTP/);
  });

  it('sin red, estado 0 y un mensaje en castellano', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    const err = await fail();
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(0);
    expect(err.message).toMatch(/conexión/i);
  });

  it('un pedido cancelado sigue siendo AbortError', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new DOMException('x', 'AbortError'); }));
    expect((await fail()).name).toBe('AbortError');
  });
});

describe('sesión vencida', () => {
  const heard = vi.fn();
  beforeEach(() => { heard.mockClear(); window.addEventListener(SESSION_EXPIRED, heard); });
  afterEach(() => { window.removeEventListener(SESSION_EXPIRED, heard); });

  it('un 401 con sesión la borra y avisa una sola vez', async () => {
    store.set('token', 'vencido');
    respond(401, { error: 'Token inválido' });
    await Promise.all([fail(), fail()]);
    expect(store.has('token')).toBe(false);
    expect(heard).toHaveBeenCalledOnce();
  });

  it('un 401 del login no es una sesión vencida', async () => {
    respond(401, { error: 'Credenciales inválidas' });
    await fail('/api/auth/login');
    expect(heard).not.toHaveBeenCalled();
  });

  it('un 401 de un pedido viejo no borra un token más nuevo', async () => {
    store.set('token', 'viejo');
    vi.stubGlobal('fetch', vi.fn(async () => { store.set('token', 'nuevo'); return new Response('{}', { status: 401 }); }));
    await fail();
    expect(store.get('token')).toBe('nuevo');
    expect(heard).not.toHaveBeenCalled();
  });

  it('subir una imagen pasa por el mismo camino y no fuerza el Content-Type', async () => {
    store.set('token', 't');
    respond(200, { url: '/api/uploads/x.webp' }, { 'X-Refreshed-Token': 'renovado' });
    await uploadImage(new File(['x'], 'x.png', { type: 'image/png' }), 'Mi app');
    const [, init] = vi.mocked(fetch).mock.calls[0];
    expect(new Headers(init!.headers).has('Content-Type')).toBe(false);
    expect(init!.body).toBeInstanceOf(FormData);
    expect(store.get('token')).toBe('renovado');
  });
});
