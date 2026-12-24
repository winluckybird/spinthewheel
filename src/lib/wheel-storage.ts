import {
  DEFAULT_SPIN_BEHAVIOR,
  SPIN_EASINGS,
  type SpinBehavior,
  type SpinEasing,
  type WheelOption,
  type WheelTheme,
} from './wheel-engine';

export interface WheelConfigV1 {
  version: 1;
  options: WheelOption[];
  theme: WheelTheme;
  muted: boolean;
}

export interface WheelConfig {
  version: 2;
  options: WheelOption[];
  theme: WheelTheme;
  muted: boolean;
  spinBehavior: SpinBehavior;
  noRepeat: boolean;
  largeText: boolean;
}

export interface StorageResult<T> {
  value: T | null;
  warning?: string;
  migrated?: boolean;
}

export type ConfigParseResult = StorageResult<WheelConfig>;

export const LEGACY_CONFIG_VERSION = 1;
export const CONFIG_VERSION = 2;

export const DEFAULT_WHEEL_PREFERENCES = {
  spinBehavior: { ...DEFAULT_SPIN_BEHAVIOR },
  noRepeat: false,
  largeText: false,
};

export const UNREADABLE_CONFIG = 'Wheel configuration was unreadable; starting fresh.';
export const OLD_VERSION_CONFIG = 'Wheel configuration uses an unsupported version; starting fresh.';
export const UNAVAILABLE = 'Local storage unavailable; could not save or load. Wheel still works.';
export const QUOTA_EXCEEDED =
  'Local storage is full; export your wheel or clear saved data. Wheel still works.';

const MAX_LABEL_LENGTH = 100;
const MAX_OPTIONS = 1000;
const MAX_DURATION = 5000;
const MAX_REVOLUTIONS = 5;
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

function keyFor(namespace: string): string {
  return `spin-the-wheel:${namespace}`;
}

function escapeLabel(label: string): string {
  return label.replace(/\\/g, '\\\\').replace(/\|/g, '\\|');
}

function unescapeLabel(label: string): string {
  return label.replace(/\\([\\|])/g, '$1');
}

export function parseOptionsText(text: string): WheelOption[] {
  return text
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      let separator = -1;
      for (let index = 0; index < line.length; index += 1) {
        if (line[index] === '|' && line[index - 1] !== '\\') separator = index;
      }
      if (separator === -1) return { label: unescapeLabel(line) };

      const label = unescapeLabel(line.slice(0, separator));
      const weight = Number(line.slice(separator + 1).trim());
      return Number.isFinite(weight) && weight > 0 ? { label, weight } : { label: unescapeLabel(line) };
    });
}

export function optionsToText(options: WheelOption[]): string {
  return options
    .map((option) =>
      option.weight === undefined ? escapeLabel(option.label) : `${escapeLabel(option.label)}|${option.weight}`,
    )
    .join('\n');
}

function copyOption(option: WheelOption): WheelOption {
  return {
    label: option.label,
    ...(option.weight === undefined ? {} : { weight: option.weight }),
  };
}

function parseSharedFields(raw: Record<string, unknown>): Pick<WheelConfig, 'options' | 'theme' | 'muted'> | null {
  if (!Array.isArray(raw.options) || raw.options.length > MAX_OPTIONS) return null;
  if (raw.theme !== 'light' && raw.theme !== 'dark') return null;
  if (typeof raw.muted !== 'boolean') return null;

  const options: WheelOption[] = [];
  for (const item of raw.options) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
    const option = item as Record<string, unknown>;
    if (
      typeof option.label !== 'string' ||
      option.label.length === 0 ||
      option.label.length > MAX_LABEL_LENGTH ||
      CONTROL_CHARS.test(option.label)
    ) {
      return null;
    }
    if (
      option.weight !== undefined &&
      (typeof option.weight !== 'number' || !Number.isFinite(option.weight) || option.weight <= 0)
    ) {
      return null;
    }
    options.push(copyOption({ label: option.label, weight: option.weight as number | undefined }));
  }

  return { options, theme: raw.theme, muted: raw.muted };
}

function parseSpinBehavior(value: unknown): SpinBehavior | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const { duration, revolutions, easing, direction } = raw;
  if (
    typeof duration !== 'number' ||
    !Number.isFinite(duration) ||
    duration < 0 ||
    duration > MAX_DURATION ||
    typeof revolutions !== 'number' ||
    !Number.isFinite(revolutions) ||
    revolutions < 0 ||
    revolutions > MAX_REVOLUTIONS ||
    typeof easing !== 'string' ||
    !(easing in SPIN_EASINGS) ||
    (direction !== 1 && direction !== -1)
  ) {
    return null;
  }
  return { duration, revolutions, easing: easing as SpinEasing, direction };
}

export function migrateWheelConfigV1(config: WheelConfigV1): WheelConfig {
  return {
    version: CONFIG_VERSION,
    options: config.options.map(copyOption),
    theme: config.theme,
    muted: config.muted,
    spinBehavior: { ...DEFAULT_WHEEL_PREFERENCES.spinBehavior },
    noRepeat: DEFAULT_WHEEL_PREFERENCES.noRepeat,
    largeText: DEFAULT_WHEEL_PREFERENCES.largeText,
  };
}

export function toLegacyWheelConfig(config: WheelConfig | WheelConfigV1): WheelConfigV1 {
  return {
    version: LEGACY_CONFIG_VERSION,
    options: config.options.map(copyOption),
    theme: config.theme,
    muted: config.muted,
  };
}

export function parseWheelConfig(value: unknown): ConfigParseResult {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { value: null, warning: UNREADABLE_CONFIG };
  }
  const raw = value as Record<string, unknown>;
  const shared = parseSharedFields(raw);
  if (!shared) return { value: null, warning: UNREADABLE_CONFIG };

  if (raw.version === LEGACY_CONFIG_VERSION) {
    return {
      value: migrateWheelConfigV1({ version: LEGACY_CONFIG_VERSION, ...shared }),
      migrated: true,
    };
  }
  if (raw.version !== CONFIG_VERSION) {
    return { value: null, warning: OLD_VERSION_CONFIG };
  }

  const spinBehavior = parseSpinBehavior(raw.spinBehavior);
  if (
    !spinBehavior ||
    typeof raw.noRepeat !== 'boolean' ||
    typeof raw.largeText !== 'boolean'
  ) {
    return { value: null, warning: UNREADABLE_CONFIG };
  }

  return {
    value: {
      version: CONFIG_VERSION,
      ...shared,
      spinBehavior,
      noRepeat: raw.noRepeat,
      largeText: raw.largeText,
    },
  };
}

export function isQuotaExceededError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const name = (error as { name?: unknown }).name;
  return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED';
}

function withStore<T>(operation: (store: Storage) => StorageResult<T>, unavailableWarning: string): StorageResult<T> {
  let store: Storage | null;
  try {
    store = globalThis.localStorage ?? null;
  } catch {
    return { value: null, warning: unavailableWarning };
  }
  if (!store) return { value: null, warning: unavailableWarning };
  try {
    return operation(store);
  } catch (error) {
    return { value: null, warning: isQuotaExceededError(error) ? QUOTA_EXCEEDED : unavailableWarning };
  }
}

export function createWheelStorage(namespace: string) {
  const key = keyFor(namespace);

  return {
    load(): StorageResult<WheelConfig> {
      return withStore<WheelConfig>((store) => {
        const raw = store.getItem(key);
        if (!raw) return { value: null };
        let parsed: unknown;
        try {
          parsed = JSON.parse(raw);
        } catch {
          return { value: null, warning: UNREADABLE_CONFIG };
        }
        const result = parseWheelConfig(parsed);
        return result.value
          ? { value: result.value, migrated: result.migrated }
          : { value: null, warning: result.warning };
      }, UNAVAILABLE);
    },

    save(config: WheelConfig): StorageResult<null> {
      return withStore<null>((store) => {
        store.setItem(key, JSON.stringify(config));
        return { value: null };
      }, UNAVAILABLE);
    },
  };
}
