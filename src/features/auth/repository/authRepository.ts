import { getClientDeviceInfo } from '@/lib/api/config';
import {
  httpClient,
  refreshAccessTokenSingleFlight,
} from '@/lib/api/httpClient';
import { tokenStorage } from '@/lib/api/tokenStorage';
import type { UserRole } from '@/lib/constants/app';
import type { PermissionKey } from '@/lib/constants/permissions';
import { biText } from '@/lib/i18n';
import { queryClient } from '@/lib/query/queryClient';
import { useSessionStore, type AppLocale } from '@/lib/stores/session.store';
import { normalizeDigitsToEnglish } from '@/lib/utils/digits';

import { normalizeBangladeshPhone } from '../schemas/auth.schema';
import type {
  AuthSessionResult,
  AuthUser,
  DemoAccountSummary,
  PasswordLoginInput,
  PinLoginInput,
  RegisterShopInput,
  ResetPasswordInput,
  ShopSelectionOption,
  ShopSummary,
} from '../types/auth.types';

interface BackendShopDto {
  readonly id: string;
  readonly name: string;
  readonly businessType: string;
  readonly phone: string;
  readonly address: string;
  readonly currencyCode: string;
  readonly logoUrl?: string | null;
  readonly logoPublicId?: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly deletedAt?: string | null;
  readonly settings?: {
    readonly appLocale?: AppLocale;
    readonly receiptLocale?: AppLocale;
  } | null;
}

interface BackendUserDto {
  readonly id: string;
  readonly shopId: string;
  readonly fullName: string;
  readonly phone: string;
  readonly role: UserRole;
  readonly isActive: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly deletedAt?: string | null;
}

interface BackendTokensDto {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly expiresAt: string;
}

type BackendLoginData =
  | {
      readonly requiresShopSelection: true;
      readonly shops: readonly ShopSelectionOption[];
    }
  | {
      readonly requiresShopSelection: false;
      readonly user: BackendUserDto;
      readonly shop: BackendShopDto;
      readonly permissions: readonly PermissionKey[];
      readonly tokens: BackendTokensDto;
    };

interface BackendRegisterData {
  readonly user: BackendUserDto;
  readonly shop: BackendShopDto;
  readonly settings?: {
    readonly appLocale?: AppLocale;
    readonly receiptLocale?: AppLocale;
  } | null;
  readonly permissions: readonly PermissionKey[];
  readonly tokens: BackendTokensDto;
}

interface BackendMeData {
  readonly user: BackendUserDto;
  readonly shop: BackendShopDto;
  readonly permissions: readonly PermissionKey[];
}

export class ShopSelectionRequiredError extends Error {
  readonly shops: readonly ShopSelectionOption[];

  constructor(shops: readonly ShopSelectionOption[]) {
    super(
      biText(
        'একাধিক দোকান পাওয়া গেছে — লগইন করতে একটি দোকান নির্বাচন করুন',
        'Multiple shops found — select a shop to continue'
      )
    );
    this.name = 'ShopSelectionRequiredError';
    this.shops = shops;
  }
}

function mapUser(dto: BackendUserDto): AuthUser {
  return {
    id: dto.id,
    shopId: dto.shopId,
    fullName: dto.fullName,
    phone: dto.phone,
    role: dto.role,
    isActive: dto.isActive,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    deletedAt: dto.deletedAt ?? null,
  };
}

function mapShop(dto: BackendShopDto): ShopSummary {
  return {
    id: dto.id,
    name: dto.name,
    businessType: dto.businessType,
    phone: dto.phone,
    address: dto.address,
    currencyCode: dto.currencyCode,
    logoUrl: dto.logoUrl ?? null,
    logoPublicId: dto.logoPublicId ?? null,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    deletedAt: dto.deletedAt ?? null,
  };
}

function syncShopLocales(
  settings?: {
    readonly appLocale?: AppLocale;
    readonly receiptLocale?: AppLocale;
  } | null
): void {
  if (!settings) {
    return;
  }
  const store = useSessionStore.getState();
  if (settings.appLocale === 'bn' || settings.appLocale === 'en') {
    store.setLocale(settings.appLocale);
  }
  if (settings.receiptLocale === 'bn' || settings.receiptLocale === 'en') {
    store.setReceiptLocale(settings.receiptLocale);
  }
}

async function authenticateWithCredentials(
  endpoint: '/api/v1/auth/login' | '/api/v1/auth/login-pin',
  payload: Record<string, unknown>
): Promise<AuthSessionResult> {
  const data = await httpClient.post<BackendLoginData>(
    endpoint,
    {
      ...payload,
      deviceInfo: getClientDeviceInfo(),
    },
    { requiresAuth: false }
  );

  if (data.requiresShopSelection) {
    throw new ShopSelectionRequiredError(data.shops);
  }

  await tokenStorage.setTokens({
    accessToken: data.tokens.accessToken,
    refreshToken: data.tokens.refreshToken,
  });

  const result: AuthSessionResult = {
    user: mapUser(data.user),
    shop: mapShop(data.shop),
    permissions: data.permissions,
  };

  useSessionStore.getState().setAuthSession(result);
  return result;
}

export interface AuthRepository {
  getDemoAccounts(): Promise<readonly DemoAccountSummary[]>;
  getSessionDetails(
    userId: string,
    shopId: string
  ): Promise<AuthSessionResult | null>;
  loginWithPassword(input: PasswordLoginInput): Promise<AuthSessionResult>;
  loginWithPin(input: PinLoginInput): Promise<AuthSessionResult>;
  registerShop(input: RegisterShopInput): Promise<AuthSessionResult>;
  restoreSession(): Promise<AuthSessionResult | null>;
  logout(allDevices?: boolean): Promise<void>;
  resetDemoPassword(input: ResetPasswordInput): Promise<void>;
}

export const authRepository: AuthRepository = {
  async getDemoAccounts() {
    return [];
  },

  async getSessionDetails(userId, shopId) {
    const storeState = useSessionStore.getState();
    const hasToken = Boolean(tokenStorage.getAccessToken());

    if (!hasToken) {
      if (
        storeState.user &&
        storeState.shop &&
        storeState.user.id === userId &&
        storeState.shop.id === shopId
      ) {
        return {
          user: storeState.user,
          shop: storeState.shop,
          permissions: storeState.permissions ?? undefined,
        };
      }
      return null;
    }

    try {
      const me = await httpClient.get<BackendMeData>('/api/v1/auth/me');
      const result: AuthSessionResult = {
        user: mapUser(me.user),
        shop: mapShop(me.shop),
        permissions: me.permissions,
      };
      useSessionStore.getState().setAuthSession(result);
      syncShopLocales(me.shop.settings);
      return result;
    } catch {
      if (
        storeState.user &&
        storeState.shop &&
        storeState.user.id === userId &&
        storeState.shop.id === shopId
      ) {
        return {
          user: storeState.user,
          shop: storeState.shop,
          permissions: storeState.permissions ?? undefined,
        };
      }
      return null;
    }
  },

  async loginWithPassword(input) {
    const phone = normalizeBangladeshPhone(input.phone);
    return authenticateWithCredentials('/api/v1/auth/login', {
      phone,
      password: input.password.trim(),
      ...(input.shopId ? { shopId: input.shopId } : {}),
    });
  },

  async loginWithPin(input) {
    const phone = normalizeBangladeshPhone(input.phone);
    const pin = normalizeDigitsToEnglish(input.pin).trim();
    return authenticateWithCredentials('/api/v1/auth/login-pin', {
      phone,
      pin,
      ...(input.shopId ? { shopId: input.shopId } : {}),
    });
  },

  async registerShop(input) {
    const data = await httpClient.post<BackendRegisterData>(
      '/api/v1/auth/register-shop',
      {
        shopName: input.shopName.trim(),
        businessType: input.businessType.trim(),
        shopPhone: normalizeBangladeshPhone(input.shopPhone),
        address: input.address.trim(),
        ownerName: input.ownerName.trim(),
        ownerPhone: normalizeBangladeshPhone(input.ownerPhone),
        password: input.password.trim(),
        pin: normalizeDigitsToEnglish(input.pin).trim(),
        deviceInfo: getClientDeviceInfo(),
      },
      { requiresAuth: false }
    );

    await tokenStorage.setTokens({
      accessToken: data.tokens.accessToken,
      refreshToken: data.tokens.refreshToken,
    });

    const result: AuthSessionResult = {
      user: mapUser(data.user),
      shop: mapShop(data.shop),
      permissions: data.permissions,
    };

    useSessionStore.getState().setAuthSession(result);
    syncShopLocales(data.settings);
    return result;
  },

  async restoreSession() {
    const store = useSessionStore.getState();
    try {
      const existingRefresh = await tokenStorage.getRefreshToken();
      if (!existingRefresh) {
        store.setAuthBootstrapped(true);
        return null;
      }

      const freshAccessToken = await refreshAccessTokenSingleFlight();
      if (!freshAccessToken) {
        store.setAuthBootstrapped(true);
        return null;
      }

      const me = await httpClient.get<BackendMeData>('/api/v1/auth/me');
      const result: AuthSessionResult = {
        user: mapUser(me.user),
        shop: mapShop(me.shop),
        permissions: me.permissions,
      };
      store.setAuthSession(result);
      syncShopLocales(me.shop.settings);
      return result;
    } catch {
      store.setAuthBootstrapped(true);
      return null;
    }
  },

  async logout(allDevices = false) {
    try {
      const refreshToken = await tokenStorage.getRefreshToken();
      if (tokenStorage.getAccessToken()) {
        await httpClient.post(
          '/api/v1/auth/logout',
          {
            ...(refreshToken ? { refreshToken } : {}),
            allDevices,
          },
          { timeoutMs: 5_000 }
        );
      }
    } catch {
      // Always clear local session even if server logout fails or network is down
    } finally {
      await tokenStorage.clearAll();
      useSessionStore.getState().clearSession();
      queryClient.clear();
    }
  },

  async resetDemoPassword(_input) {
    throw new Error(
      biText(
        'নিরাপত্তার স্বার্থে পাসওয়ার্ড রিসেট করতে আপনার দোকানের মালিক বা অ্যাডমিনের সহায়তা নিন',
        'For security, ask your shop owner or admin to update your credentials'
      )
    );
  },
};
