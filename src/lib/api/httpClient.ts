import { biText } from '@/lib/i18n';
import { createUuid } from '@/lib/utils/ids';

import { API_BASE_URL, getClientDeviceInfo } from './config';
import { tokenStorage } from './tokenStorage';

export interface ApiPaginationMeta {
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly totalPages: number;
}

export interface ApiSuccessEnvelope<T> {
  readonly success: true;
  readonly data: T;
  readonly meta?: ApiPaginationMeta;
  readonly requestId: string | null;
}

interface ApiErrorPayload {
  readonly success: false;
  readonly error?: {
    readonly code?: string;
    readonly message?: string;
    readonly details?: unknown;
  };
  readonly requestId?: string | null;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId: string | null;
  readonly details?: unknown;

  constructor(params: {
    readonly status: number;
    readonly code: string;
    readonly message: string;
    readonly requestId?: string | null;
    readonly details?: unknown;
  }) {
    super(params.message);
    this.name = 'ApiClientError';
    this.status = params.status;
    this.code = params.code;
    this.requestId = params.requestId ?? null;
    this.details = params.details;
  }
}

export interface ApiRequestOptions {
  readonly method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  readonly body?: unknown;
  readonly query?: Record<string, string | number | boolean | undefined | null>;
  readonly requiresAuth?: boolean;
  readonly timeoutMs?: number;
  readonly headers?: Record<string, string>;
}

const DEFAULT_TIMEOUT_MS = 15_000;

const AUTH_NO_REFRESH_PATHS = new Set([
  '/api/v1/auth/login',
  '/api/v1/auth/login-pin',
  '/api/v1/auth/register-shop',
  '/api/v1/auth/refresh',
]);

type SessionExpiredHandler = () => void;
let sessionExpiredHandler: SessionExpiredHandler | null = null;

export function registerSessionExpiredHandler(
  handler: SessionExpiredHandler | null
): void {
  sessionExpiredHandler = handler;
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | boolean | undefined | null>
): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = `${API_BASE_URL}${normalizedPath}`;
  if (!query) {
    return base;
  }
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, String(value));
    }
  }
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

async function performFetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiClientError({
        status: 408,
        code: 'TIMEOUT',
        message: biText(
          'সার্ভার থেকে উত্তর আসতে দেরি হচ্ছে — আবার চেষ্টা করুন',
          'Server request timed out — please try again'
        ),
      });
    }
    throw new ApiClientError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: biText(
        'সার্ভারের সাথে সংযোগ পাওয়া যাচ্ছে না — ইন্টারনেট বা ব্যাকএন্ড যাচাই করুন',
        'Unable to reach server — check network or backend service'
      ),
    });
  } finally {
    clearTimeout(timer);
  }
}

async function parseErrorResponse(res: Response): Promise<ApiClientError> {
  let payload: ApiErrorPayload | null = null;
  try {
    payload = (await res.json()) as ApiErrorPayload;
  } catch {
    payload = null;
  }

  const code = payload?.error?.code ?? `HTTP_${res.status}`;
  const fallbackMessage =
    res.status === 429
      ? biText(
          'অতিরিক্ত রিকোয়েস্ট পাঠানো হয়েছে — কিছুক্ষণ পর চেষ্টা করুন',
          'Too many requests — please try again shortly'
        )
      : biText('সার্ভার রিকোয়েস্ট ব্যর্থ হয়েছে', 'Server request failed');

  return new ApiClientError({
    status: res.status,
    code,
    message: payload?.error?.message ?? fallbackMessage,
    requestId: payload?.requestId ?? res.headers.get('x-request-id'),
    details: payload?.error?.details,
  });
}

let inFlightRefresh: Promise<string | null> | null = null;

/**
 * Single-flight refresh mutex: concurrent 401 calls await one refresh request
 * so rotating SHA-256 refresh tokens are never reused concurrently.
 */
export async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  inFlightRefresh = (async () => {
    const refreshToken = await tokenStorage.getRefreshToken();
    if (!refreshToken) {
      return null;
    }

    try {
      const res = await performFetchWithTimeout(
        buildUrl('/api/v1/auth/refresh'),
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Request-Id': createUuid(),
          },
          body: JSON.stringify({
            refreshToken,
            deviceInfo: getClientDeviceInfo(),
          }),
        },
        DEFAULT_TIMEOUT_MS
      );

      if (!res.ok) {
        await tokenStorage.clearAll();
        sessionExpiredHandler?.();
        return null;
      }

      const envelope = (await res.json()) as ApiSuccessEnvelope<{
        readonly tokens: {
          readonly accessToken: string;
          readonly refreshToken: string;
          readonly expiresAt: string;
        };
      }>;

      const tokens = envelope.data?.tokens;
      if (!tokens?.accessToken || !tokens?.refreshToken) {
        await tokenStorage.clearAll();
        sessionExpiredHandler?.();
        return null;
      }

      await tokenStorage.setTokens({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      });
      return tokens.accessToken;
    } catch {
      return null;
    }
  })().finally(() => {
    inFlightRefresh = null;
  });

  return inFlightRefresh;
}

async function executeRequest<T>(
  path: string,
  options: ApiRequestOptions,
  hasRetried = false
): Promise<ApiSuccessEnvelope<T>> {
  const {
    method = 'GET',
    body,
    query,
    requiresAuth = true,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    headers: extraHeaders,
  } = options;

  const headers: Record<string, string> = {
    'X-Request-Id': createUuid(),
    ...extraHeaders,
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (requiresAuth) {
    let accessToken = tokenStorage.getAccessToken();
    if (!accessToken) {
      accessToken = await refreshAccessTokenSingleFlight();
    }
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }
  }

  const res = await performFetchWithTimeout(
    buildUrl(path, query),
    {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    },
    timeoutMs
  );

  if (
    res.status === 401 &&
    requiresAuth &&
    !hasRetried &&
    !AUTH_NO_REFRESH_PATHS.has(path)
  ) {
    const freshToken = await refreshAccessTokenSingleFlight();
    if (freshToken) {
      return executeRequest<T>(path, options, true);
    }
  }

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  return (await res.json()) as ApiSuccessEnvelope<T>;
}

export const httpClient = {
  requestEnvelope<T>(
    path: string,
    options: ApiRequestOptions = {}
  ): Promise<ApiSuccessEnvelope<T>> {
    return executeRequest<T>(path, options, false);
  },

  async get<T>(
    path: string,
    options: Omit<ApiRequestOptions, 'method' | 'body'> = {}
  ): Promise<T> {
    const res = await executeRequest<T>(path, { ...options, method: 'GET' });
    return res.data;
  },

  async post<T>(
    path: string,
    body?: unknown,
    options: Omit<ApiRequestOptions, 'method' | 'body'> = {}
  ): Promise<T> {
    const res = await executeRequest<T>(path, {
      ...options,
      method: 'POST',
      body,
    });
    return res.data;
  },

  async patch<T>(
    path: string,
    body?: unknown,
    options: Omit<ApiRequestOptions, 'method' | 'body'> = {}
  ): Promise<T> {
    const res = await executeRequest<T>(path, {
      ...options,
      method: 'PATCH',
      body,
    });
    return res.data;
  },

  async delete<T>(
    path: string,
    body?: unknown,
    options: Omit<ApiRequestOptions, 'method' | 'body'> = {}
  ): Promise<T> {
    const res = await executeRequest<T>(path, {
      ...options,
      method: 'DELETE',
      body,
    });
    return res.data;
  },

  async getAllPages<T>(
    path: string,
    options: Omit<ApiRequestOptions, 'method' | 'body'> & {
      readonly pageSize?: number;
    } = {}
  ): Promise<T[]> {
    const { pageSize = 100, query, ...rest } = options;
    const first = await executeRequest<T[]>(path, {
      ...rest,
      method: 'GET',
      query: { ...query, page: 1, limit: pageSize },
    });
    const items = [...first.data];
    const totalPages = first.meta?.totalPages ?? 1;
    for (let page = 2; page <= totalPages; page += 1) {
      const next = await executeRequest<T[]>(path, {
        ...rest,
        method: 'GET',
        query: { ...query, page, limit: pageSize },
      });
      items.push(...next.data);
    }
    return items;
  },
};
