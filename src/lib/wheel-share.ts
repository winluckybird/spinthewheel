import type { WheelOption } from './wheel-engine';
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

/** Marker appended to the compact binary payload; legacy JSON always starts with `{` (0x7B). */
export const COMPACT_SHARE_MAGIC = 0x57;
const COMPACT_RAW_FORMAT = 0x01;
const COMPACT_LZW_FORMAT = 0x02;
const MAX_COMPACT_OPTIONS = 1000;
const MAX_LABEL_BYTES = 400;
const MAX_WEIGHT_BYTES = 32;
const MAX_DECOMPRESSED_BYTES = 64_000;
const WEIGHT_TEXT = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

const LZW_CLEAR = 256;
const LZW_END = 257;
const LZW_FIRST = 258;
const LZW_MAX_CODE = 4095;

const INVALID_LINK = 'Shared link was unreadable.';
export const TOO_LONG_LINK = 'Shared link is too long to use.';
export const SHARE_LINK_TOO_LONG =
  'This wheel is too long for a share link. Export JSON or download a file instead.';
const INVALID_JSON = 'JSON file was unreadable.';
const TOO_LARGE_FILE = 'JSON file is too large.';

export interface ShareValidationResult {
  ok: boolean;
  warning?: string;
}

export interface ShareLinkResult {
  link: string | null;
  warning?: string;
}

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

/** Pure 12-bit LZW compressor over bytes, with periodic dictionary resets. */
export function compressShareBytes(bytes: Uint8Array): Uint8Array {
  const output: number[] = [];
  let bitBuffer = 0;
  let bitCount = 0;
  const emit = (code: number): void => {
    bitBuffer |= code << bitCount;
    bitCount += 12;
    while (bitCount >= 8) {
      output.push(bitBuffer & 0xff);
      bitBuffer >>>= 8;
      bitCount -= 8;
    }
  };

  let dictionary = new Map<string, number>();
  let nextCode = LZW_FIRST;
  const reset = (): void => {
    dictionary = new Map();
    for (let byte = 0; byte < 256; byte += 1) dictionary.set(String.fromCharCode(byte), byte);
    nextCode = LZW_FIRST;
  };
  reset();
  emit(LZW_CLEAR);

  let word = '';
  for (const byte of bytes) {
    const combined = word + String.fromCharCode(byte);
    if (dictionary.has(combined)) {
      word = combined;
    } else {
      emit(dictionary.get(word)!);
      if (nextCode <= LZW_MAX_CODE) {
        dictionary.set(combined, nextCode);
        nextCode += 1;
      } else {
        emit(LZW_CLEAR);
        reset();
      }
      word = String.fromCharCode(byte);
    }
  }
  if (word.length > 0) emit(dictionary.get(word)!);
  emit(LZW_END);
  if (bitCount > 0) output.push(bitBuffer & 0xff);
  return new Uint8Array(output);
}

/** Pure strict inverse of `compressShareBytes`; rejects truncated, corrupt or oversized streams. */
export function decompressShareBytes(bytes: Uint8Array, maxOutputBytes = MAX_DECOMPRESSED_BYTES): Uint8Array {
  let bitBuffer = 0;
  let bitCount = 0;
  let offset = 0;
  const readCode = (): number | null => {
    while (bitCount < 12) {
      if (offset >= bytes.length) return null;
      bitBuffer |= bytes[offset]! << bitCount;
      bitCount += 8;
      offset += 1;
    }
    const code = bitBuffer & 0xfff;
    bitBuffer >>>= 12;
    bitCount -= 12;
    return code;
  };

  let entries: number[][] = [];
  let nextCode = LZW_FIRST;
  const reset = (): void => {
    entries = Array.from({ length: 256 }, (_, index) => [index]);
    nextCode = LZW_FIRST;
  };
  if (readCode() !== LZW_CLEAR) throw new Error('Invalid compressed share stream');
  reset();

  const output: number[] = [];
  let previous: number[] | null = null;
  for (;;) {
    const code = readCode();
    if (code === null) throw new Error('Truncated compressed share stream');
    if (code === LZW_END) break;
    if (code === LZW_CLEAR) {
      reset();
      previous = null;
      continue;
    }
    let entry: number[];
    if (code < 256) entry = [code];
    else if (code < nextCode) entry = entries[code]!;
    else if (previous && code === nextCode) entry = [...previous, previous[0]!];
    else throw new Error('Invalid compressed share code');

    if (output.length + entry.length > maxOutputBytes) throw new Error('Decompressed share data is too large');
    output.push(...entry);
    if (previous && nextCode <= LZW_MAX_CODE) {
      entries[nextCode] = [...previous, entry[0]!];
      nextCode += 1;
    }
    previous = entry;
  }
  if (bitBuffer !== 0) throw new Error('Trailing data in compressed share stream');
  return new Uint8Array(output);
}

function writeVarint(output: number[], value: number): void {
  let remaining = value;
  while (remaining >= 0x80) {
    output.push((remaining & 0x7f) | 0x80);
    remaining = Math.floor(remaining / 128);
  }
  output.push(remaining);
}

function readVarint(data: Uint8Array, cursor: { index: number }): number {
  let value = 0;
  let shift = 0;
  for (let byteIndex = 0; byteIndex < 5; byteIndex += 1) {
    if (cursor.index >= data.length) throw new Error('Truncated compact share varint');
    const byte = data[cursor.index++]!;
    value += (byte & 0x7f) * 2 ** shift;
    if ((byte & 0x80) === 0) return value;
    shift += 7;
  }
  throw new Error('Invalid compact share varint');
}

function encodeCompactPayload(config: WheelConfigV1): Uint8Array {
  const encoder = new TextEncoder();
  const payload: number[] = [];
  writeVarint(payload, config.options.length);
  for (const option of config.options) {
    const labelBytes = encoder.encode(option.label);
    writeVarint(payload, labelBytes.length);
    for (const byte of labelBytes) payload.push(byte);
    if (option.weight === undefined) {
      writeVarint(payload, 0);
    } else {
      const weightBytes = encoder.encode(String(option.weight));
      writeVarint(payload, weightBytes.length);
      for (const byte of weightBytes) payload.push(byte);
    }
  }
  return new Uint8Array(payload);
}

function encodeCompactBytes(config: WheelConfigV1, payload: Uint8Array, compressed: boolean): Uint8Array {
  const flags = (config.theme === 'dark' ? 0x01 : 0) | (config.muted ? 0x02 : 0);
  const body = compressed ? compressShareBytes(payload) : payload;
  return new Uint8Array([COMPACT_SHARE_MAGIC, compressed ? COMPACT_LZW_FORMAT : COMPACT_RAW_FORMAT, flags, ...body]);
}

function decodeCompactBytes(bytes: Uint8Array): ConfigParseResult {
  const format = bytes[1];
  const flags = bytes[2];
  if (flags === undefined || (flags & ~0x03) !== 0) return { value: null, warning: INVALID_LINK };
  if (format !== COMPACT_RAW_FORMAT && format !== COMPACT_LZW_FORMAT) return { value: null, warning: INVALID_LINK };

  const payload = format === COMPACT_LZW_FORMAT
    ? decompressShareBytes(bytes.subarray(3), MAX_DECOMPRESSED_BYTES)
    : bytes.subarray(3);

  const cursor = { index: 0 };
  const count = readVarint(payload, cursor);
  if (count > MAX_COMPACT_OPTIONS) return { value: null, warning: INVALID_LINK };
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const options: WheelOption[] = [];
  for (let index = 0; index < count; index += 1) {
    const labelLength = readVarint(payload, cursor);
    if (labelLength === 0 || labelLength > MAX_LABEL_BYTES) return { value: null, warning: INVALID_LINK };
    if (cursor.index + labelLength > payload.length) return { value: null, warning: INVALID_LINK };
    const label = decoder.decode(payload.subarray(cursor.index, cursor.index + labelLength));
    cursor.index += labelLength;

    const weightLength = readVarint(payload, cursor);
    let weight: number | undefined;
    if (weightLength > 0) {
      if (weightLength > MAX_WEIGHT_BYTES || cursor.index + weightLength > payload.length) {
        return { value: null, warning: INVALID_LINK };
      }
      const weightText = decoder.decode(payload.subarray(cursor.index, cursor.index + weightLength));
      cursor.index += weightLength;
      if (!WEIGHT_TEXT.test(weightText)) return { value: null, warning: INVALID_LINK };
      weight = Number(weightText);
    }
    options.push({ label, ...(weight === undefined ? {} : { weight }) });
  }
  if (cursor.index !== payload.length) return { value: null, warning: INVALID_LINK };

  return parseWheelConfig({
    version: 1,
    options,
    theme: (flags & 0x01) === 1 ? 'dark' : 'light',
    muted: (flags & 0x02) === 0x02,
  });
}

export function encodeConfigToHash(config: ShareableConfig): string {
  const legacy = toLegacyWheelConfig(config);
  const legacyHash = `${HASH_PREFIX}${bytesToBase64Url(new TextEncoder().encode(JSON.stringify(legacy)))}`;
  const payload = encodeCompactPayload(legacy);
  const candidates = [
    legacyHash,
    `${HASH_PREFIX}${bytesToBase64Url(encodeCompactBytes(legacy, payload, false))}`,
    `${HASH_PREFIX}${bytesToBase64Url(encodeCompactBytes(legacy, payload, true))}`,
  ];
  return candidates.reduce((shortest, candidate) => (candidate.length < shortest.length ? candidate : shortest));
}

export function validateShareHash(hash: string): ShareValidationResult {
  if (!hash) return { ok: true };
  if (hash.length > MAX_HASH_LENGTH) return { ok: false, warning: TOO_LONG_LINK };
  if (!hash.startsWith(HASH_PREFIX)) return { ok: false, warning: INVALID_LINK };
  if (!/^[A-Za-z0-9_-]+$/.test(hash.slice(HASH_PREFIX.length))) return { ok: false, warning: INVALID_LINK };
  return { ok: true };
}

/** Pure encode-side guard: never returns an over-limit (undecodable) share link. */
export function createShareLink(baseUrl: string, config: ShareableConfig): ShareLinkResult {
  const hash = encodeConfigToHash(config);
  const validation = validateShareHash(hash);
  if (!validation.ok) {
    return { link: null, warning: validation.warning === TOO_LONG_LINK ? SHARE_LINK_TOO_LONG : validation.warning };
  }
  return { link: `${baseUrl.split('#')[0]}${hash}` };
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
  const validation = validateShareHash(hash);
  if (!validation.ok) return { value: null, warning: validation.warning };

  const payload = hash.slice(HASH_PREFIX.length);
  try {
    const bytes = base64UrlToBytes(payload);
    if (bytes[0] === COMPACT_SHARE_MAGIC) return decodeCompactBytes(bytes);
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
