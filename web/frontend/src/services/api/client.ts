import { ApiError, type ApiErrorBody } from './errors';

interface ApiClientOptions {
  baseUrl?: string;
  timeoutMs?: number;
}

/**
 * Single boundary for future backend communication. No provider keys and no
 * AI engine code ever enter the browser bundle. No endpoint is wired yet, so
 * requests fail explicitly instead of pretending to work.
 */
export class ApiClient {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor({ baseUrl = '', timeoutMs = 15_000 }: ApiClientOptions = {}) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.timeoutMs = timeoutMs;
  }

  get isConfigured(): boolean {
    return this.baseUrl.length > 0;
  }

  async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    if (!this.isConfigured) {
      throw new ApiError('The Nerdlyy API is not connected yet.', {
        code: 'API_NOT_CONFIGURED',
      });
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          ...(init.body ? { 'Content-Type': 'application/json' } : {}),
          ...init.headers,
        },
      });

      if (!response.ok) {
        let body: ApiErrorBody = {};
        try {
          body = (await response.json()) as ApiErrorBody;
        } catch {
          // A non-JSON error body is still an error; keep the status.
        }
        throw new ApiError(body.message ?? `Request failed with status ${response.status}.`, {
          status: response.status,
          code: body.code,
        });
      }

      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new ApiError('The request timed out.', { code: 'REQUEST_TIMEOUT' });
      }
      throw new ApiError('The request could not be completed.', { code: 'NETWORK_ERROR' });
    } finally {
      window.clearTimeout(timeout);
    }
  }
}

export const api = new ApiClient({
  baseUrl: import.meta.env.VITE_API_BASE_URL ?? '',
});
