import {
  ApiClientError,
  httpClient,
  registerNetworkStatusHandler,
  registerSessionExpiredHandler,
} from '@/lib/api/httpClient';
import { tokenStorage } from '@/lib/api/tokenStorage';
import {
  authRepository,
  ShopSelectionRequiredError,
} from '@/features/auth/repository/authRepository';
import { useSessionStore } from '@/lib/stores/session.store';

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  const normalized = Object.fromEntries(
    Object.entries(extraHeaders).map(([k, v]) => [k.toLowerCase(), v])
  );
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get: (name: string) => normalized[name.toLowerCase()] ?? null,
    },
    json: async () => body,
  } as unknown as Response;
}

describe('Phase 1 API Client & Auth Repository', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    await tokenStorage.clearAll();
    useSessionStore.getState().clearSession();
    registerSessionExpiredHandler(null);
    registerNetworkStatusHandler(null);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('uses single-flight refresh mutex when concurrent calls receive 401', async () => {
    await tokenStorage.setTokens({
      accessToken: 'expired_access_token',
      refreshToken: 'valid_refresh_token_12345678901234567890',
    });

    let refreshCount = 0;
    let protectedAttempt = 0;

    globalThis.fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/v1/auth/refresh')) {
        refreshCount += 1;
        await new Promise((resolve) => setTimeout(resolve, 15));
        return jsonResponse({
          success: true,
          data: {
            tokens: {
              accessToken: 'fresh_access_token',
              refreshToken: 'rotated_refresh_token_1234567890123456',
              expiresAt: '2027-01-01T01:00:00.000Z',
            },
          },
          requestId: 'req-refresh',
        });
      }

      protectedAttempt += 1;
      if (protectedAttempt <= 3) {
        return jsonResponse(
          {
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Expired' },
            requestId: 'req-401',
          },
          401
        );
      }

      return jsonResponse({
        success: true,
        data: { ok: true },
        requestId: 'req-ok',
      });
    }) as typeof fetch;

    const results = await Promise.all([
      httpClient.get<{ ok: boolean }>('/api/v1/shop'),
      httpClient.get<{ ok: boolean }>('/api/v1/shop'),
      httpClient.get<{ ok: boolean }>('/api/v1/shop'),
    ]);

    expect(results).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
    expect(refreshCount).toBe(1);
    expect(tokenStorage.getAccessToken()).toBe('fresh_access_token');
    expect(await tokenStorage.getRefreshToken()).toBe(
      'rotated_refresh_token_1234567890123456'
    );
  });

  it('logs in via backend API, stores tokens, handles multi-shop selection, and logs out', async () => {
    globalThis.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/v1/auth/login')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as { shopId?: string };
        if (!body.shopId) {
          return jsonResponse({
            success: true,
            data: {
              requiresShopSelection: true,
              shops: [
                {
                  shopId: '11111111-1111-4111-8111-111111111111',
                  shopName: 'মা-বাবা এন্টারপ্রাইজ',
                  role: 'owner',
                },
              ],
            },
            requestId: 'req-select',
          });
        }
        return jsonResponse({
          success: true,
          data: {
            requiresShopSelection: false,
            user: {
              id: '10000000-0000-4000-8000-000000000001',
              shopId: '11111111-1111-4111-8111-111111111111',
              fullName: 'মোঃ করিম উদ্দিন',
              phone: '01711112233',
              role: 'owner',
              isActive: true,
              createdAt: '2026-12-31T00:00:00.000Z',
              updatedAt: '2026-12-31T00:00:00.000Z',
            },
            shop: {
              id: '11111111-1111-4111-8111-111111111111',
              name: 'মা-বাবা এন্টারপ্রাইজ',
              businessType: 'মুদি ও ডিপার্টমেন্টাল স্টোর',
              phone: '01711112233',
              address: 'নিউ মার্কেট, ময়মনসিংহ',
              currencyCode: 'BDT',
              createdAt: '2026-12-31T00:00:00.000Z',
              updatedAt: '2026-12-31T00:00:00.000Z',
            },
            permissions: ['sales.create', 'reports.view'],
            tokens: {
              accessToken: 'jwt_access_1',
              refreshToken: 'opaque_refresh_123456789012345678901234',
              expiresAt: '2027-01-01T01:00:00.000Z',
            },
          },
          requestId: 'req-login',
        });
      }

      if (url.endsWith('/api/v1/auth/logout')) {
        return jsonResponse({ success: true, data: { loggedOut: true }, requestId: 'req-out' });
      }

      return jsonResponse(
        {
          success: false,
          error: { code: 'NOT_FOUND', message: 'Not found' },
          requestId: 'req-404',
        },
        404
      );
    }) as typeof fetch;

    await expect(
      authRepository.loginWithPassword({
        phone: '01711112233',
        password: 'Hisab@1234',
      })
    ).rejects.toBeInstanceOf(ShopSelectionRequiredError);

    const session = await authRepository.loginWithPassword({
      phone: '01711112233',
      password: 'Hisab@1234',
      shopId: '11111111-1111-4111-8111-111111111111',
    });

    expect(session.user.fullName).toBe('মোঃ করিম উদ্দিন');
    expect(useSessionStore.getState().isUnlocked).toBe(true);
    expect(tokenStorage.getAccessToken()).toBe('jwt_access_1');

    await authRepository.logout();
    expect(useSessionStore.getState().isUnlocked).toBe(false);
    expect(tokenStorage.getAccessToken()).toBeNull();
    expect(await tokenStorage.getRefreshToken()).toBeNull();
  });

  it('surfaces typed ApiClientError on backend failure responses', async () => {
    globalThis.fetch = jest.fn(async () =>
      jsonResponse(
        {
          success: false,
          error: {
            code: 'ACCOUNT_LOCKED',
            message: 'অ্যাকাউন্ট সাময়িকভাবে লক রয়েছে',
          },
          requestId: 'req-423',
        },
        423
      )
    ) as typeof fetch;

    await expect(
      authRepository.loginWithPin({ phone: '01711112233', pin: '1234' })
    ).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 423,
      code: 'ACCOUNT_LOCKED',
    } satisfies Partial<ApiClientError>);
  });

  it('retries once with the same Idempotency-Key after transient network failure', async () => {
    await tokenStorage.setTokens({
      accessToken: 'acc-valid',
      refreshToken: 'ref-valid',
    });

    const sentKeys: string[] = [];
    let attempt = 0;

    globalThis.fetch = jest.fn(async (_url, init) => {
      const headers = (init?.headers ?? {}) as Record<string, string>;
      sentKeys.push(headers['Idempotency-Key'] ?? '');
      attempt += 1;
      if (attempt === 1) {
        throw new Error('Network request failed');
      }
      return jsonResponse({ success: true, data: { id: 'sale-99' } }, 201);
    }) as typeof fetch;

    const result = await httpClient.post<{ readonly id: string }>(
      '/api/v1/sales',
      { paidPaisa: 5000 },
      { idempotencyKey: 'idem-sale-uuid-0001' }
    );

    expect(result).toEqual({ id: 'sale-99' });
    expect(attempt).toBe(2);
    expect(sentKeys).toEqual(['idem-sale-uuid-0001', 'idem-sale-uuid-0001']);
  });

  it('parses 429 Retry-After header and reports network/session transitions', async () => {
    await tokenStorage.setTokens({
      accessToken: 'acc-expired',
      refreshToken: 'ref-revoked',
    });

    const networkTransitions: string[] = [];
    let sessionExpiredCount = 0;
    registerNetworkStatusHandler((status) => {
      networkTransitions.push(status);
    });
    registerSessionExpiredHandler(() => {
      sessionExpiredCount += 1;
    });

    let callCount = 0;
    globalThis.fetch = jest.fn(async (url) => {
      callCount += 1;
      const target = String(url);
      if (target.endsWith('/api/v1/auth/refresh')) {
        return jsonResponse(
          { success: false, error: { code: 'UNAUTHORIZED' } },
          401
        );
      }
      if (callCount === 1) {
        throw new Error('Offline drop');
      }
      if (callCount === 2) {
        return jsonResponse(
          { success: false, error: { code: 'UNAUTHORIZED' } },
          401
        );
      }
      return jsonResponse({}, 429, { 'Retry-After': '30' });
    }) as typeof fetch;

    await expect(httpClient.get('/api/v1/products')).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 0,
      code: 'NETWORK_ERROR',
    } satisfies Partial<ApiClientError>);

    expect(networkTransitions).toEqual(['offline']);

    await expect(
      httpClient.get('/api/v1/products', { requiresAuth: true })
    ).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 401,
      code: 'UNAUTHORIZED',
    } satisfies Partial<ApiClientError>);

    expect(sessionExpiredCount).toBe(1);
    expect(await tokenStorage.getRefreshToken()).toBeNull();

    try {
      await httpClient.get('/api/v1/products', { requiresAuth: false });
      throw new Error('Expected 429 error to be thrown');
    } catch (err) {
      expect(err).toMatchObject({
        name: 'ApiClientError',
        status: 429,
        code: 'HTTP_429',
      } satisfies Partial<ApiClientError>);
      expect((err as ApiClientError).message).toContain('30');
    }

    expect(networkTransitions).toEqual(['offline', 'online', 'online']);
  });
});
