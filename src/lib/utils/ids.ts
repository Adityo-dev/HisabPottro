import * as Crypto from 'expo-crypto';

function formatUuidV4(bytes: Uint8Array): string {
  const b = new Uint8Array(bytes);
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x40;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;

  const hex = Array.from(b, (byte) => byte.toString(16).padStart(2, '0'));
  return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10, 16).join('')}`;
}

export function createUuid(): string {
  try {
    return Crypto.randomUUID();
  } catch {
    // Non-HTTPS browser contexts (e.g. LAN http://192.168.x.x) omit crypto.randomUUID
  }

  try {
    const bytes = Crypto.getRandomValues(new Uint8Array(16));
    return formatUuidV4(bytes);
  } catch {
    const fallback = new Uint8Array(16);
    for (let i = 0; i < 16; i += 1) {
      fallback[i] = Math.floor(Math.random() * 256);
    }
    return formatUuidV4(fallback);
  }
}

export function nowIso(): string {
  return new Date().toISOString();
}
