/**
 * Único punto por el que el front habla con el backend.
 * - Rutas relativas (/api/v1/...): mismo dominio, sin CORS.
 * - credentials 'same-origin': el navegador envía la cookie de sesión.
 * - Nunca guardamos tokens en localStorage ni sessionStorage (lo prohíbe ESLint).
 * - Las peticiones que modifican datos llevan X-Requested-With (defensa anti-CSRF).
 */
const API_BASE = '/api/v1';
const CSRF_HEADERS = { 'X-Requested-With': 'hornet-app' } as const;

export interface ApiErrorBody {
  error: { code: string; message: string; requestId: string };
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface User {
  id: string;
  email: string;
  role: 'sales' | 'admin';
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  try {
    const method = init.method ?? 'GET';
    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      method,
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...(method === 'GET' ? {} : CSRF_HEADERS),
        ...init.headers,
      },
    });
    if (response.status === 204) return undefined as T;
    const body: unknown = await response.json();
    if (!response.ok) {
      const { error } = body as ApiErrorBody;
      throw new ApiError(response.status, error.code, error.message);
    }
    return body as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(0, 'NETWORK_ERROR', 'No se pudo conectar con el servidor.');
  }
}

export async function getHealth(): Promise<{ status: string }> {
  try {
    return await request<{ status: string }>('/health');
  } catch (error) {
    throw error;
  }
}

export async function login(email: string, password: string): Promise<User> {
  try {
    const { user } = await request<{ user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    return user;
  } catch (error) {
    throw error;
  }
}

export async function logout(): Promise<void> {
  try {
    await request<undefined>('/auth/logout', { method: 'POST' });
  } catch (error) {
    throw error;
  }
}

/** Devuelve el usuario de la sesión actual, o null si no hay sesión. */
export async function getCurrentUser(): Promise<User | null> {
  try {
    const { user } = await request<{ user: User }>('/auth/me');
    return user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}
