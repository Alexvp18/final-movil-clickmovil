// ─────────────────────────────────────────────────────────────
//  Cliente HTTP con timeout y errores tipados para la API REST
// ─────────────────────────────────────────────────────────────
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://dummyjson.com';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function http<T>(ruta: string, init: RequestInit = {}, timeoutMs = 12000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_URL}${ruta}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init.headers ?? {}) },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new ApiError(`El servidor respondió con un error (${res.status}).`, res.status);
    }
    return (await res.json()) as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if ((e as Error)?.name === 'AbortError') {
      throw new ApiError('El servidor tardó demasiado en responder.');
    }
    throw new ApiError('No hay conexión con el servidor. Revisa tu internet.');
  } finally {
    clearTimeout(timer);
  }
}
