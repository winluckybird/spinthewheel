import {
  parseWheelConfig,
  toLegacyWheelConfig,
  type ConfigParseResult,
  type WheelConfig,
  type WheelConfigV1,
} from './wheel-storage';

type ShareableConfig = WheelConfig | WheelConfigV1;

const HASH_PREFIX = '#wheel=';
export const MAX_HASH_LENGTH = 8000;
export const MAX_JSON_LENGTH = 1_000_000;

const INVALID_LINK = 'Shared link was unreadable.';
const TOO_LONG_LINK = 'Shared link is too long to use.';
const INVALID_JSON = 'JSON file was unreadable.';
const TOO_LARGE_FILE = 'JSON file is too large.';

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

export function encodeConfigToHash(config: ShareableConfig): string {
  const bytes = new TextEncoder().encode(JSON.stringify(toLegacyWheelConfig(config)));
  return `${HASH_PREFIX}${bytesToBase64Url(bytes)}`;
}

function parseJsonConfig(text: string, invalidWarning: string): ConfigParseResult {
  try {
    const parsed: unknown = JSON.parse(text);
    return parseWheelConfig(parsed);
  } catch {
    return { value: null, warning: invalidWarning };
  }
}

export function decodeConfigFromHash(hash: string): ConfigParseResult {
  if (!hash) return { value: null };
  if (hash.length > MAX_HASH_LENGTH) return { value: null, warning: TOO_LONG_LINK };
  if (!hash.startsWith(HASH_PREFIX)) return { value: null };

  const payload = hash.slice(HASH_PREFIX.length);
  if (!/^[A-Za-z0-9_-]+$/.test(payload)) return { value: null, warning: INVALID_LINK };

  try {
    const bytes = base64UrlToBytes(payload);
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return parseJsonConfig(text, INVALID_LINK);
  } catch {
    return { value: null, warning: INVALID_LINK };
  }
}

export function exportConfigToJson(config: ShareableConfig): string {
  return JSON.stringify(toLegacyWheelConfig(config), null, 2);
}

export function parseConfigFromJson(text: string): ConfigParseResult {
  if (text.length > MAX_JSON_LENGTH) return { value: null, warning: TOO_LARGE_FILE };
  return parseJsonConfig(text, INVALID_JSON);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard?.writeText) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
