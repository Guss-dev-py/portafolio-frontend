/**
 * Sin VITE_API_URL, un build de producción usa `/api` del mismo dominio (nginx
 * en Docker, rewrite en Vercel) y `vite dev` el backend local en :3001.
 */
export function resolveApiBase(env: { VITE_API_URL?: string; DEV: boolean }): string {
  if (env.VITE_API_URL) return env.VITE_API_URL;
  return env.DEV ? "http://localhost:3001" : "/api";
}

const BASE_URL = resolveApiBase(import.meta.env);

export function buildUrl(path: string): string {
  const base = BASE_URL.endsWith("/") ? BASE_URL.slice(0, -1) : BASE_URL;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  if (base.endsWith("/api") && normalizedPath.startsWith("/api/")) {
    return `${base}${normalizedPath.slice(4)}`;
  }

  return `${base}${normalizedPath}`;
}

/**
 * Resuelve la URL de un asset: los paths relativos (ej. /api/uploads/x.png)
 * se sirven desde el backend, así que se resuelven contra VITE_API_URL.
 * Las URLs absolutas se devuelven tal cual.
 */
export function resolveAssetUrl(url: string): string {
  return url.startsWith('/') ? buildUrl(url) : url;
}

/** Estado 0: el pedido no llegó a tener respuesta (sin red, servidor caído). */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** Errores de validación por nombre de campo. */
    public fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Evento de `window`: el servidor rechazó la sesión que estaba en uso. */
export const SESSION_EXPIRED = "admin:session-expired";

const NO_CONNECTION = "No se pudo conectar con el servidor. Revisá tu conexión.";

function fallbackMessage(status: number): string {
  if (status === 413) return "Los datos son demasiado grandes.";
  if (status === 429) return "Demasiados pedidos seguidos. Esperá unos minutos.";
  if (status >= 500) return "El servidor tuvo un problema. Probá de nuevo en unos minutos.";
  return "El servidor no aceptó el pedido.";
}

const sentence = (text: string) => (/[.!?…]$/.test(text) ? text : `${text}.`);

/** `{ error }` en los fallos generales, `{ errors: [{ field, message }] }` en los de validación. */
async function toApiError(response: Response): Promise<ApiError> {
  const body = await response.json().catch(() => null) as
    { error?: unknown; errors?: unknown } | null;
  const fields: Record<string, string> = {};
  if (Array.isArray(body?.errors)) {
    for (const item of body.errors as { field?: unknown; message?: unknown }[]) {
      if (typeof item?.message === "string") fields[String(item.field ?? "")] ??= item.message;
    }
  }
  const messages = Object.values(fields);
  if (messages.length > 0) {
    return new ApiError(response.status, messages.map(sentence).join(" "), fields);
  }
  const message = typeof body?.error === "string" ? body.error : fallbackMessage(response.status);
  return new ApiError(response.status, message);
}

/** Solo si el token rechazado sigue siendo el actual: otro pedido pudo renovarlo. */
function endExpiredSession(sentToken: string) {
  if (localStorage.getItem("token") !== sentToken) return;
  localStorage.removeItem("token");
  window.dispatchEvent(new Event(SESSION_EXPIRED));
}

interface ApiOptions extends RequestInit {
  /** Sin token: un 401 de este pedido no dice nada de la sesión guardada. */
  anonymous?: boolean;
}

/** Hace el pedido con la sesión puesta; si no salió bien, lanza `ApiError`. */
async function request(
  path: string,
  { anonymous = false, ...options }: ApiOptions = {},
): Promise<Response> {
  const token = anonymous ? null : localStorage.getItem("token");
  // Con FormData el navegador pone el Content-Type, que lleva el separador.
  const isForm = options.body instanceof FormData;
  const headers: HeadersInit = {
    ...(isForm ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers ?? {}),
  };

  let response: Response;
  try {
    response = await fetch(buildUrl(path), { ...options, headers });
  } catch (err) {
    if ((err as { name?: string } | null)?.name === "AbortError") throw err;
    throw new ApiError(0, NO_CONNECTION);
  }

  // Sesión deslizante: el backend renueva el JWT por header cuando está por vencer
  const refreshed = response.headers.get("X-Refreshed-Token");
  if (refreshed) {
    try {
      localStorage.setItem("token", refreshed);
    } catch { /* almacenamiento no disponible */ }
  }

  if (!response.ok) {
    if (response.status === 401 && token) endExpiredSession(token);
    throw await toApiError(response);
  }

  return response;
}

export async function apiClient<T>(path: string, options?: ApiOptions): Promise<T> {
  const response = await request(path, options);

  // Handle 204 No Content
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

/** Para archivos que necesitan la sesión: un enlace común no manda el token. */
export async function apiBlob(path: string, options?: ApiOptions): Promise<Blob> {
  return (await request(path, options)).blob();
}
