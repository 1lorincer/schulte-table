const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api';

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export type QueryParams = Record<string, string | number | boolean | null | undefined>;

function withQuery(path: string, params?: QueryParams): string {
  if (!params) {
    return `${BASE_URL}${path}`;
  }
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== '') {
      search.set(key, String(value));
    }
  }
  const query = search.toString();
  return query ? `${BASE_URL}${path}?${query}` : `${BASE_URL}${path}`;
}

/**
 * Тонкий транспорт. credentials: 'include' обязателен — сессия держится
 * на httpOnly-cookie, которую выдаёт сервер.
 */
export class HttpClient {
  async request<T>(path: string, init: RequestInit = {}, params?: QueryParams): Promise<T> {
    let response: Response;
    try {
      response = await fetch(withQuery(path, params), {
        credentials: 'include',
        headers: init.body ? { 'Content-Type': 'application/json' } : undefined,
        ...init,
      });
    } catch {
      throw new ApiError('Сервер недоступен', 0);
    }

    if (!response.ok) {
      const message = await response
        .json()
        .then((body: { message?: string | string[] }) =>
          Array.isArray(body.message) ? body.message.join(', ') : body.message,
        )
        .catch(() => undefined);
      throw new ApiError(message ?? `Ошибка запроса (${response.status})`, response.status);
    }

    if (response.status === 204) {
      return undefined as T;
    }
    return (await response.json()) as T;
  }

  get<T>(path: string, params?: QueryParams): Promise<T> {
    return this.request<T>(path, { method: 'GET' }, params);
  }

  post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, {
      method: 'POST',
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, {
      method: 'PATCH',
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  delete<T>(path: string): Promise<T> {
    return this.request<T>(path, { method: 'DELETE' });
  }
}

export const httpClient = new HttpClient();
