import { tokenStorage } from '@/lib/api/tokenStorage';
import { useSessionStore } from '@/lib/stores/session.store';
import { settingsRepository } from '@/features/settings/repository/settingsRepository';
import { userRepository } from '@/features/users/repository/userRepository';
import { memberEditFormSchema } from '@/features/users/schemas/user.schema';

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => null },
    json: async () => body,
  } as unknown as Response;
}

describe('Phase 2 Settings & Users API Repositories', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    await tokenStorage.setTokens({
      accessToken: 'valid_access_token',
      refreshToken: 'valid_refresh_token_12345678901234567890',
    });
    useSessionStore.getState().setAuthSession({
      user: {
        id: '10000000-0000-4000-8000-000000000001',
        shopId: '11111111-1111-4111-8111-111111111111',
        fullName: 'মোঃ করিম উদ্দিন',
        phone: '01711112233',
        role: 'owner',
        isActive: true,
        createdAt: '2026-12-31T00:00:00.000Z',
        updatedAt: '2026-12-31T00:00:00.000Z',
        deletedAt: null,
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
        deletedAt: null,
      },
      permissions: ['settings.manage', 'users.manage'],
    });
  });

  afterEach(async () => {
    globalThis.fetch = originalFetch;
    await tokenStorage.clearAll();
    useSessionStore.getState().clearSession();
    jest.restoreAllMocks();
  });

  it('loads settings overview with server stats and updates shop config', async () => {
    const fetchMock = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/api/v1/shop') && (!init?.method || init.method === 'GET')) {
        return jsonResponse({
          success: true,
          data: {
            id: '11111111-1111-4111-8111-111111111111',
            name: 'মা-বাবা এন্টারপ্রাইজ',
            businessType: 'মুদি ও ডিপার্টমেন্টাল স্টোর',
            phone: '01711112233',
            address: 'নিউ মার্কেট, ময়মনসিংহ',
            currencyCode: 'BDT',
            createdAt: '2026-12-31T00:00:00.000Z',
            updatedAt: '2026-12-31T00:00:00.000Z',
            settings: {
              id: 'set-1',
              shopId: '11111111-1111-4111-8111-111111111111',
              allowNegativeStock: false,
              defaultTaxPercent: '2.50',
              roundToTaka: true,
              receiptWidthMm: 80,
              voiceAssistantEnabled: true,
              appLocale: 'bn',
              receiptLocale: 'bn',
              updatedAt: '2026-12-31T00:00:00.000Z',
            },
            stats: {
              productsCount: 27,
              salesCount: 16,
              customersCount: 10,
              purchasesCount: 9,
              expensesCount: 12,
            },
          },
          requestId: 'req-shop',
        });
      }
      if (url.endsWith('/api/v1/shop/settings') && init?.method === 'PATCH') {
        return jsonResponse({
          success: true,
          data: { id: 'set-1' },
          requestId: 'req-set',
        });
      }
      return jsonResponse({ success: false, error: { code: 'NOT_FOUND', message: 'Not found' } }, 404);
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const overview = await settingsRepository.getSettingsOverview(
      '11111111-1111-4111-8111-111111111111'
    );
    expect(overview.config.defaultTaxPercent).toBe(2.5);
    expect(overview.config.receiptWidthMm).toBe(80);
    expect(overview.stats.productsCount).toBe(27);

    await settingsRepository.updateShopConfig({
      shopId: overview.shop.id,
      allowNegativeStock: false,
      defaultTaxPercent: 5,
      roundToTaka: true,
      receiptWidthMm: 58,
      voiceAssistantEnabled: true,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/shop/settings'),
      expect.objectContaining({ method: 'PATCH' })
    );
  });

  it('fetches team members, member detail, and omits empty optional credentials on edit', async () => {
    const parsedOptional = memberEditFormSchema.parse({
      fullName: 'রাফি আহমেদ',
      phone: '০১৭১১-৩৩৪৪৬৬',
      role: 'cashier',
      password: '',
      pin: '',
      isActive: true,
    });
    expect(parsedOptional.phone).toBe('01711334466');
    expect(parsedOptional.password).toBe('');

    const fetchMock = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/api/v1/users?') || url.endsWith('/api/v1/users')) {
        return jsonResponse({
          success: true,
          data: [
            {
              id: '10000000-0000-4000-8000-000000000001',
              shopId: '11111111-1111-4111-8111-111111111111',
              fullName: 'মোঃ করিম উদ্দিন',
              phone: '01711112233',
              role: 'owner',
              isActive: true,
              lastLoginAt: null,
              createdAt: '2026-12-31T00:00:00.000Z',
              updatedAt: '2026-12-31T00:00:00.000Z',
            },
          ],
          meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
          requestId: 'req-users',
        });
      }
      if (url.endsWith('/api/v1/users/10000000-0000-4000-8000-000000000003') && init?.method === 'PATCH') {
        const sent = JSON.parse(String(init.body ?? '{}')) as Record<string, unknown>;
        expect(sent.password).toBeUndefined();
        expect(sent.pin).toBeUndefined();
        return jsonResponse({
          success: true,
          data: {
            id: '10000000-0000-4000-8000-000000000003',
            shopId: '11111111-1111-4111-8111-111111111111',
            fullName: 'রাফি আহমেদ',
            phone: '01711334466',
            role: 'cashier',
            isActive: true,
            createdAt: '2026-12-31T00:00:00.000Z',
            updatedAt: '2026-12-31T00:00:00.000Z',
          },
          requestId: 'req-patch',
        });
      }
      return jsonResponse({ success: false, error: { code: 'NOT_FOUND', message: 'Not found' } }, 404);
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const team = await userRepository.getTeamOverview(
      '11111111-1111-4111-8111-111111111111'
    );
    expect(team.members).toHaveLength(1);
    expect(team.members[0]?.shopName).toBe('মা-বাবা এন্টারপ্রাইজ');

    const updated = await userRepository.updateMember({
      id: '10000000-0000-4000-8000-000000000003',
      fullName: 'রাফি আহমেদ',
      phone: '01711334466',
      role: 'cashier',
      password: '',
      pin: '',
      isActive: true,
    });
    expect(updated.role).toBe('cashier');
  });
});
