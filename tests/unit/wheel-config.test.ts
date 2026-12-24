import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  addNamedWheel,
  CONFIG_VERSION,
  createInitialWheelCatalog,
  createNamedWheelStorage,
  createWheelStorage,
  DEFAULT_WHEEL_NAME,
  DEFAULT_WHEEL_PREFERENCES,
  deleteNamedWheel,
  DUPLICATE_WHEEL_NAME,
  INVALID_WHEEL_NAME,
  isQuotaExceededError,
  LAST_WHEEL_WARNING,
  LEGACY_CONFIG_VERSION,
  migrateWheelConfigV1,
  OLD_VERSION_CONFIG,
  optionsToText,
  parseNamedWheelCatalog,
  parseOptionsText,
  parseOptionsTextWithWarnings,
  parseWheelConfig,
  QUOTA_EXCEEDED,
  renameNamedWheel,
  selectNamedWheel,
  UNAVAILABLE,
  UNREADABLE_CONFIG,
  UNREADABLE_WHEEL_LIST,
  toLegacyWheelConfig,
  updateNamedWheelConfig,
  type NamedWheelCatalog,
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

const mathConfig: WheelConfig = {
  ...v2Config,
  options: [{ label: 'Math A' }, { label: 'Math B' }],
  theme: 'light',
  muted: false,
};
const readingConfig: WheelConfig = {
  version: 2,
  options: [{ label: 'Reading A' }, { label: 'Reading B' }],
  theme: 'dark',
  muted: true,
  spinBehavior: { duration: 5000, revolutions: 5, easing: 'dramatic', direction: -1 },
  noRepeat: true,
  largeText: true,
};

describe('Multiple named wheels state', () => {
  it('creates an initial named catalog from a single config with no data loss', () => {
    const catalog = createInitialWheelCatalog(mathConfig);

    expect(catalog.wheels).toHaveLength(1);
    expect(catalog.wheels[0].name).toBe(DEFAULT_WHEEL_NAME);
    expect(catalog.wheels[0].config).toEqual(mathConfig);
    expect(catalog.activeId).toBe(catalog.wheels[0].id);
  });

  it('adds a second named wheel with isolated config and activates it', () => {
    const initial = createInitialWheelCatalog(mathConfig);
    const result = addNamedWheel(initial, 'Reading class', readingConfig);

    expect(result.warning).toBeUndefined();
    const catalog = result.value!;
    expect(catalog.wheels).toHaveLength(2);
    expect(catalog.activeId).toBe(catalog.wheels[1].id);
    expect(catalog.wheels[0].config).toEqual(mathConfig);
    expect(catalog.wheels[1]).toMatchObject({ name: 'Reading class', config: readingConfig });
    expect(initial.wheels).toHaveLength(1);
  });

  it('rejects blank, overlong and duplicate wheel names with readable warnings', () => {
    const initial = createInitialWheelCatalog(mathConfig);
    const added = addNamedWheel(initial, 'Reading class', readingConfig).value!;

    expect(addNamedWheel(initial, '   ', readingConfig)).toEqual({ value: null, warning: INVALID_WHEEL_NAME });
    expect(addNamedWheel(initial, 'x'.repeat(61), readingConfig)).toEqual({ value: null, warning: INVALID_WHEEL_NAME });
    expect(addNamedWheel(added, 'reading class', readingConfig)).toEqual({ value: null, warning: DUPLICATE_WHEEL_NAME });
    expect(renameNamedWheel(added, added.wheels[0].id, 'reading class')).toEqual({
      value: null,
      warning: DUPLICATE_WHEEL_NAME,
    });
  });

  it('renames a wheel without changing its config or active selection', () => {
    const initial = createInitialWheelCatalog(mathConfig);
    const result = renameNamedWheel(initial, initial.activeId, '  Math class  ');

    expect(result.warning).toBeUndefined();
    expect(result.value!.wheels[0]).toMatchObject({ name: 'Math class', config: mathConfig });
    expect(result.value!.activeId).toBe(initial.activeId);
  });

  it('switches active wheel and updates only the active wheel config', () => {
    const added = addNamedWheel(createInitialWheelCatalog(mathConfig), 'Reading class', readingConfig).value!;
    const switched = selectNamedWheel(added, added.wheels[0].id).value!;
    expect(switched.activeId).toBe(added.wheels[0].id);

    const updated = updateNamedWheelConfig(switched, {
      ...mathConfig,
      options: [{ label: 'Math C' }],
      theme: 'dark',
    });
    expect(updated.wheels[0].config.options).toEqual([{ label: 'Math C' }]);
    expect(updated.wheels[0].config.theme).toBe('dark');
    expect(updated.wheels[1].config).toEqual(readingConfig);
    expect(switched.wheels[0].config).toEqual(mathConfig);
    expect(selectNamedWheel(added, 'missing-id')).toEqual({ value: null, warning: UNREADABLE_WHEEL_LIST });
  });

  it('deletes a wheel and keeps a valid active wheel but refuses deleting the last one', () => {
    const added = addNamedWheel(createInitialWheelCatalog(mathConfig), 'Reading class', readingConfig).value!;
    const deleted = deleteNamedWheel(added, added.wheels[0].id).value!;

    expect(deleted.wheels).toHaveLength(1);
    expect(deleted.wheels[0].config).toEqual(readingConfig);
    expect(deleted.activeId).toBe(deleted.wheels[0].id);
    expect(deleteNamedWheel(deleted, deleted.activeId)).toEqual({ value: null, warning: LAST_WHEEL_WARNING });
  });

  it('validates catalog structure on parse', () => {
    const valid = createInitialWheelCatalog(mathConfig);
    expect(parseNamedWheelCatalog(valid).catalog).toEqual(valid);
    expect(parseNamedWheelCatalog(null).warning).toBe(UNREADABLE_WHEEL_LIST);
    expect(parseNamedWheelCatalog({ ...valid, version: 99 }).warning).toBe(UNREADABLE_WHEEL_LIST);
    expect(parseNamedWheelCatalog({ ...valid, activeId: 'missing' }).warning).toBe(UNREADABLE_WHEEL_LIST);
    expect(parseNamedWheelCatalog({ ...valid, wheels: [] }).warning).toBe(UNREADABLE_WHEEL_LIST);
    const duplicated = addNamedWheel(valid, 'Second', readingConfig).value!;
    expect(parseNamedWheelCatalog({ ...duplicated, wheels: [duplicated.wheels[0], { ...duplicated.wheels[1], name: DEFAULT_WHEEL_NAME }] }).warning)
      .toBe(UNREADABLE_WHEEL_LIST);
  });
});

describe('createNamedWheelStorage local persistence', () => {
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

  it('upgrades a legacy single-wheel v1 entry into an initial named wheel and mirrors the active config', () => {
    const entries = stubStorage({ 'spin-the-wheel:home': JSON.stringify(legacyConfig) });
    const storage = createNamedWheelStorage('home');

    const loaded = storage.load();
    expect(loaded.migrated).toBe(true);
    expect(loaded.warning).toBeUndefined();
    expect(loaded.catalog?.wheels).toHaveLength(1);
    expect(loaded.catalog?.wheels[0]).toMatchObject({ name: DEFAULT_WHEEL_NAME, config: parseWheelConfig(legacyConfig).value });

    const catalog = loaded.catalog!;
    expect(storage.save(catalog)).toEqual({ value: null });
    expect(JSON.parse(entries.get('spin-the-wheel:home:wheels')!)).toEqual(catalog);
    expect(JSON.parse(entries.get('spin-the-wheel:home')!)).toEqual(parseWheelConfig(legacyConfig).value);
    expect(storage.load()).toEqual({ catalog });
  });

  it('persists multiple named wheels and switches the mirrored active config on save', () => {
    const entries = stubStorage();
    const storage = createNamedWheelStorage('home');
    const added = addNamedWheel(createInitialWheelCatalog(mathConfig), 'Reading class', readingConfig).value!;

    expect(storage.save(added)).toEqual({ value: null });
    expect(JSON.parse(entries.get('spin-the-wheel:home')!)).toEqual(readingConfig);
    expect(storage.load().catalog).toEqual(added);

    const switched = selectNamedWheel(added, added.wheels[0].id).value!;
    expect(storage.save(switched)).toEqual({ value: null });
    expect(JSON.parse(entries.get('spin-the-wheel:home')!)).toEqual(mathConfig);
    expect(storage.load().catalog).toEqual(switched);
  });

  it('warns and falls back to the legacy config when the catalog is corrupt', () => {
    stubStorage({
      'spin-the-wheel:home:wheels': '{not json',
      'spin-the-wheel:home': JSON.stringify(v2Config),
    });
    const loaded = createNamedWheelStorage('home').load();

    expect(loaded.warning).toBe(UNREADABLE_WHEEL_LIST);
    expect(loaded.catalog?.wheels).toHaveLength(1);
    expect(loaded.catalog?.wheels[0].config).toEqual(v2Config);
  });

  it('returns a readable warning when storage is unavailable', () => {
    vi.stubGlobal('localStorage', {
      get getItem(): never {
        throw new Error('storage denied');
      },
      setItem(): never {
        throw new Error('storage denied');
      },
    } as unknown as Storage);
    const storage = createNamedWheelStorage('home');

    expect(storage.load().warning).toMatch(/could not save/i);
    expect(storage.save(createInitialWheelCatalog(mathConfig)).warning).toMatch(/could not save/i);
  });
});

describe('primary options textarea parsing', () => {
  it('trims labels and weights while skipping blank lines', () => {
    expect(parseOptionsText('  Alice  | 3 \n\n Bob \r\n Charlie|1.5 ')).toEqual([
      { label: 'Alice', weight: 3 },
      { label: 'Bob' },
      { label: 'Charlie', weight: 1.5 },
    ]);
  });

  it('caps line count and label length with readable warnings', () => {
    const lines = Array.from({ length: 1003 }, (_, index) => `Item ${index + 1}`);
    const capped = parseOptionsTextWithWarnings(lines.join('\n'));
    expect(capped.options).toHaveLength(1000);
    expect(capped.options[999]).toEqual({ label: 'Item 1000' });
    expect(capped.warnings).toHaveLength(1);
    expect(capped.warnings[0]).toMatch(/1000/);
    expect(capped.warnings[0]).toMatch(/3 lines/);

    const tooLong = parseOptionsTextWithWarnings(`  ${'x'.repeat(101)}  \nBob`);
    expect(tooLong.options).toEqual([{ label: 'Bob' }]);
    expect(tooLong.warnings).toHaveLength(1);
    expect(tooLong.warnings[0]).toMatch(/100 characters/);
    expect(parseWheelConfig({ ...v2Config, options: tooLong.options }).warning).toBeUndefined();
  });

  it('warns and skips invalid weights and control characters', () => {
    const result = parseOptionsTextWithWarnings('Alice|0\nBob|-2\nCharlie\u0007\nDiana');
    expect(result.options).toEqual([{ label: 'Diana' }]);
    expect(result.warnings).toHaveLength(3);
    expect(result.warnings[0]).toMatch(/line 1/i);
    expect(result.warnings[0]).toMatch(/positive number/i);
    expect(result.warnings[1]).toMatch(/line 2/i);
    expect(result.warnings[2]).toMatch(/control characters/i);
  });

  it('round-trips escaped labels and weights through optionsToText', () => {
    const options = [{ label: 'Alice|B' }, { label: 'Bob\\C', weight: 2 }, { label: '  Diana  ' }];
    const text = optionsToText(options);
    expect(text).toBe('Alice\\|B\nBob\\\\C|2\n  Diana  ');
    expect(parseOptionsText(text)).toEqual([
      { label: 'Alice|B' },
      { label: 'Bob\\C', weight: 2 },
      { label: 'Diana' },
    ]);
  });
});
