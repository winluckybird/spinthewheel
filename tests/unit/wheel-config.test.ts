import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CONFIG_VERSION,
  createWheelStorage,
  DEFAULT_WHEEL_PREFERENCES,
  isQuotaExceededError,
  LEGACY_CONFIG_VERSION,
  migrateWheelConfigV1,
  OLD_VERSION_CONFIG,
  parseWheelConfig,
  QUOTA_EXCEEDED,
  UNAVAILABLE,
  UNREADABLE_CONFIG,
  toLegacyWheelConfig,
  type WheelConfig,
  type WheelConfigV1,
} from '../../src/lib/wheel-storage';
import {
  decodeConfigFromHash,
  encodeConfigToHash,
  exportConfigToJson,
  parseConfigFromJson,
} from '../../src/lib/wheel-share';

const legacyConfig: WheelConfigV1 = {
  version: 1,
  options: [{ label: 'Alice', weight: 3 }, { label: 'Bob' }],
  theme: 'dark',
  muted: true,
};

const v2Config: WheelConfig = {
  version: 2,
  options: [{ label: 'Alice', weight: 3 }, { label: 'Bob' }],
  theme: 'dark',
  muted: true,
  spinBehavior: { duration: 3000, revolutions: 4, easing: 'dramatic', direction: -1 },
  noRepeat: true,
  largeText: true,
};

describe('Wheel config schema v2 and v1 migration', () => {
  it('exposes version 2 as the current config schema', () => {
    expect(CONFIG_VERSION).toBe(2);
    expect(LEGACY_CONFIG_VERSION).toBe(1);
  });

  it('migrates a valid v1 config to v2 without losing options, theme or muted', () => {
    const result = parseWheelConfig(legacyConfig);

    expect(result.warning).toBeUndefined();
    expect(result.migrated).toBe(true);
    expect(result.value).toEqual({
      version: 2,
      options: legacyConfig.options,
      theme: 'dark',
      muted: true,
      ...DEFAULT_WHEEL_PREFERENCES,
    });
  });

  it('parses a valid v2 config with explicit spin behavior and display preferences', () => {
    const result = parseWheelConfig(v2Config);

    expect(result.warning).toBeUndefined();
    expect(result.migrated).toBeFalsy();
    expect(result.value).toEqual(v2Config);
  });

  it('rejects unknown or non-numeric versions with an unsupported version warning', () => {
    for (const version of [0, 3, '2', null, undefined]) {
      expect(parseWheelConfig({ ...v2Config, version })).toEqual({
        value: null,
        warning: OLD_VERSION_CONFIG,
      });
    }
  });

  it('rejects invalid v2 preference values', () => {
    const invalidCases: unknown[] = [
      { ...v2Config, spinBehavior: { ...v2Config.spinBehavior, duration: 6000 } },
      { ...v2Config, spinBehavior: { ...v2Config.spinBehavior, duration: -1 } },
      { ...v2Config, spinBehavior: { ...v2Config.spinBehavior, revolutions: 6 } },
      { ...v2Config, spinBehavior: { ...v2Config.spinBehavior, easing: 'unknown' } },
      { ...v2Config, spinBehavior: { ...v2Config.spinBehavior, direction: 0 } },
      { ...v2Config, spinBehavior: { duration: 1000, revolutions: 2, easing: 'smooth' } },
      { ...v2Config, noRepeat: 'true' },
      { ...v2Config, largeText: 1 },
    ];

    for (const invalid of invalidCases) {
      expect(parseWheelConfig(invalid)).toEqual({ value: null, warning: UNREADABLE_CONFIG });
    }
  });

  it('rejects malformed legacy fields in both versions', () => {
    const invalidBase = [
      { ...legacyConfig, options: 'bad' },
      { ...legacyConfig, options: [{ label: '' }] },
      { ...legacyConfig, options: [{ label: 'Alice', weight: 'x' }] },
      { ...legacyConfig, theme: 'sepia' },
      { ...legacyConfig, muted: 'no' },
    ];
    for (const invalid of invalidBase) {
      expect(parseWheelConfig(invalid)).toEqual({ value: null, warning: UNREADABLE_CONFIG });
    }
    expect(parseWheelConfig({ ...invalidBase[0], version: 2, ...DEFAULT_WHEEL_PREFERENCES }))
      .toEqual({ value: null, warning: UNREADABLE_CONFIG });
  });

  it('keeps migration pure and projects a v2 config back to the legacy share shape', () => {
    const migrated = migrateWheelConfigV1(legacyConfig);
    expect(migrated).toEqual(parseWheelConfig(legacyConfig).value);
    expect(legacyConfig).toEqual({
      version: 1,
      options: [{ label: 'Alice', weight: 3 }, { label: 'Bob' }],
      theme: 'dark',
      muted: true,
    });
    expect(toLegacyWheelConfig(v2Config)).toEqual(legacyConfig);
  });
});

describe('Share and JSON compatibility with v1 config format', () => {
  it('round-trips v1 JSON and share hashes into migrated v2 configs', () => {
    const json = exportConfigToJson(toLegacyWheelConfig(v2Config));
    expect(JSON.parse(json)).toEqual(legacyConfig);
    expect(parseConfigFromJson(json).value).toEqual(parseWheelConfig(legacyConfig).value);

    const hash = encodeConfigToHash(toLegacyWheelConfig(v2Config));
    expect(decodeConfigFromHash(hash).value).toEqual(parseWheelConfig(legacyConfig).value);
  });

  it('accepts explicit v2 JSON while exporting the compatible v1 shape', () => {
    expect(parseConfigFromJson(JSON.stringify(v2Config)).value).toEqual(v2Config);
    expect(JSON.parse(exportConfigToJson(v2Config))).toEqual(legacyConfig);
  });

  it('rejects an unsupported version in share links and JSON', () => {
    const unsupported = JSON.stringify({ ...legacyConfig, version: 99 });
    expect(parseConfigFromJson(unsupported)).toEqual({ value: null, warning: OLD_VERSION_CONFIG });
  });
});

describe('createWheelStorage local persistence', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubStorage(seed: Record<string, string> = {}) {
    const entries = new Map(Object.entries(seed));
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => entries.get(key) ?? null,
      setItem: (key: string, value: string) => entries.set(key, value),
    } as unknown as Storage);
    return entries;
  }

  it('loads a v1 entry as migrated v2 and saves v2 preferences back', () => {
    const entries = stubStorage({ 'spin-the-wheel:home': JSON.stringify(legacyConfig) });
    const storage = createWheelStorage('home');

    const loaded = storage.load();
    expect(loaded.migrated).toBe(true);
    expect(loaded.value).toEqual(parseWheelConfig(legacyConfig).value);

    expect(storage.save(v2Config)).toEqual({ value: null });
    expect(JSON.parse(entries.get('spin-the-wheel:home')!)).toEqual(v2Config);
    expect(storage.load()).toEqual({ value: v2Config });
  });

  it('returns a readable warning for corrupt saved JSON and falls back', () => {
    stubStorage({ 'spin-the-wheel:home': '{not json' });
    expect(createWheelStorage('home').load()).toEqual({ value: null, warning: UNREADABLE_CONFIG });
  });

  it('classifies quota errors distinctly from generic storage failures', () => {
    expect(isQuotaExceededError(new DOMException('Quota exceeded', 'QuotaExceededError'))).toBe(true);
    expect(isQuotaExceededError({ name: 'NS_ERROR_DOM_QUOTA_REACHED' })).toBe(true);
    expect(isQuotaExceededError({ name: 'QuotaExceededError', code: 22 })).toBe(true);
    expect(isQuotaExceededError(new DOMException('Denied', 'SecurityError'))).toBe(false);
    expect(isQuotaExceededError(new Error('disk full'))).toBe(false);
    expect(isQuotaExceededError(null)).toBe(false);
    expect(QUOTA_EXCEEDED).not.toBe(UNAVAILABLE);
  });

  it('reports a distinct quota warning when setItem hits the storage limit', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      },
    } as unknown as Storage);

    expect(createWheelStorage('home').save(v2Config)).toEqual({ value: null, warning: QUOTA_EXCEEDED });
  });

  it('reports generic storage unavailability when setItem fails for another reason', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('Access denied', 'SecurityError');
      },
    } as unknown as Storage);

    expect(createWheelStorage('home').save(v2Config)).toEqual({ value: null, warning: UNAVAILABLE });
  });
});
