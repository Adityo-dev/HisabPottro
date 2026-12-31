import Constants from 'expo-constants';
import { Platform } from 'react-native';

const DEFAULT_API_PORT = 4000;

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

function extractHostFromHostUri(hostUri: string | undefined): string | null {
  if (!hostUri) {
    return null;
  }
  const withoutProtocol = hostUri.replace(/^[a-zA-Z]+:\/\//, '');
  const hostPart = withoutProtocol.split(':')[0]?.trim();
  return hostPart || null;
}

export function resolveApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configured) {
    return stripTrailingSlash(configured);
  }

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.location?.hostname) {
      return `http://${window.location.hostname}:${DEFAULT_API_PORT}`;
    }
    return `http://localhost:${DEFAULT_API_PORT}`;
  }

  const expoHost = extractHostFromHostUri(Constants.expoConfig?.hostUri);
  if (expoHost) {
    return `http://${expoHost}:${DEFAULT_API_PORT}`;
  }

  if (Platform.OS === 'android') {
    return `http://10.0.2.2:${DEFAULT_API_PORT}`;
  }

  return `http://localhost:${DEFAULT_API_PORT}`;
}

export const API_BASE_URL = resolveApiBaseUrl();

export function getClientDeviceInfo(): string {
  if (Platform.OS === 'web') {
    return 'Web Browser';
  }
  const deviceName = Constants.deviceName?.trim();
  const osLabel = Platform.OS === 'ios' ? 'iOS' : 'Android';
  return deviceName ? `${osLabel} · ${deviceName}`.slice(0, 200) : osLabel;
}
