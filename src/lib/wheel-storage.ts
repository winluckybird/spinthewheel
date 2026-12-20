import type { WheelOption, WheelTheme } from './wheel-engine';

export interface WheelConfig {
  version: 1;
  options: WheelOption[];
  theme: WheelTheme;
  muted: boolean;
}

export interface StorageResult<T> {
  value: T | null;
  warning?: string;
}

export interface ConfigParseResult {
  config: WheelConfig | null;
  warning?: string;
}

export const CONFIG_VERSION = 1;

export const UNREADABLE_CONFIG = 'Wheel configuration was unreadable; starting fresh.';
export const OLD_VERSION_CONFIG = 'Wheel configuration uses an unsupported version; starting fresh.';
const UNAVAILABLE = 'Local storage unavailable; could not save or load. Wheel still works.';

const MAX_LABEL_LENGTH = 100;
const MAX_OPTIONS = 1000;
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

function keyFor(namespace: string): string {
  return `spin-the-wheel:${namespace}`;
}

export function parseOptionsText(text: string): WheelOption[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => {
      const [label, rawWeight] = line.split('|').map((part) => part.trim());
      const weight = rawWeight ? Number(rawWeight) : undefined;
      return weight !== undefined && Number.isFinite(weight) && weight > 0 ? { label, weight } : { label };
    });
}

export function optionsToText(options: WheelOption[]): string {
  return options
    .map((option) => (option.weight === undefined ? option.label : `${option.label}|${option.weight}`))
    .join('\n');
}

export function parseWheelConfig(value: unknown): ConfigParseResult {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { config: null, warning: UNREADABLE_CONFIG };
  }
  const raw = value as Record<string, unknown>;
  if (raw.version !== CONFIG_VERSION) {
    return { config: null, warning: OLD_VERSION_CONFIG };
  }
  if (!Array.isArray(raw.options) || raw.options.length > MAX_OPTIONS) {
    return { config: null, warning: UNREADABLE_CONFIG };
  }
  if (raw.theme !== 'light' && raw.theme !== 'dark') {
    return { config: null, warning: UNREADABLE_CONFIG };
  }
  if (typeof raw.muted !== 'boolean') {
    return { config: null, warning: UNREADABLE_CONFIG };
  }

  const options: WheelOption[] = [];
  for (const item of raw.options) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { config: null, warning: UNREADABLE_CONFIG };
    }
    const option = item as Record<string, unknown>;
    if (
      typeof option.label !== 'string' ||
      option.label.length === 0 ||
      option.label.length > MAX_LABEL_LENGTH ||
      CONTROL_CHARS.test(option.label)
    ) {
      return { config: null, warning: UNREADABLE_CONFIG };
    }
    if (
      option.weight !== undefined &&
      (typeof option.weight !== 'number' || !Number.isFinite(option.weight) || option.weight <= 0)
    ) {
      return { config: null, warning: UNREADABLE_CONFIG };
    }
    options.push({
      label: option.label,
      ...(option.weight === undefined ? {} : { weight: option.weight }),
    });
  }

  return { config: { version: CONFIG_VERSION, options, theme: raw.theme, muted: raw.muted } };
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
  } catch {
    return { value: null, warning: unavailableWarning };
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
        return result.config ? { value: result.config } : { value: null, warning: result.warning };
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
