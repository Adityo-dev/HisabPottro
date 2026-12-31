import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const REFRESH_TOKEN_KEY = 'hisabpottro_refresh_token';

/**
 * Short-lived access tokens stay in memory only so they are never persisted
 * in plaintext storage. Long-lived refresh tokens use Keychain/Keystore on
 * native and sessionStorage/memory fallback on web.
 */
let inMemoryAccessToken: string | null = null;
let inMemoryRefreshToken: string | null = null;

function isNativeSecureStoreSupported(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

export const tokenStorage = {
  getAccessToken(): string | null {
    return inMemoryAccessToken;
  },

  setAccessToken(token: string | null): void {
    inMemoryAccessToken = token;
  },

  async getRefreshToken(): Promise<string | null> {
    if (inMemoryRefreshToken) {
      return inMemoryRefreshToken;
    }

    if (isNativeSecureStoreSupported()) {
      try {
        const stored = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
        inMemoryRefreshToken = stored;
        return stored;
      } catch {
        return inMemoryRefreshToken;
      }
    }

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const stored = window.sessionStorage.getItem(REFRESH_TOKEN_KEY);
        inMemoryRefreshToken = stored;
        return stored;
      } catch {
        return inMemoryRefreshToken;
      }
    }

    return null;
  },

  async setRefreshToken(token: string | null): Promise<void> {
    inMemoryRefreshToken = token;

    if (isNativeSecureStoreSupported()) {
      try {
        if (token) {
          await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token);
        } else {
          await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
        }
      } catch {
        // Memory fallback stays updated even if Keychain/Keystore throws
      }
      return;
    }

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        if (token) {
          window.sessionStorage.setItem(REFRESH_TOKEN_KEY, token);
        } else {
          window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
        }
      } catch {
        // Ignore restricted storage mode
      }
    }
  },

  async setTokens(tokens: {
    readonly accessToken: string;
    readonly refreshToken: string;
  }): Promise<void> {
    inMemoryAccessToken = tokens.accessToken;
    await this.setRefreshToken(tokens.refreshToken);
  },

  async clearAll(): Promise<void> {
    inMemoryAccessToken = null;
    await this.setRefreshToken(null);
  },
};
