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

export const CONFIG_VERSION = 1;

const UNREADABLE = 'Saved wheel data was unreadable; starting fresh.';
const OLD_VERSION = 'Saved wheel data uses an unsupported version; starting fresh.';
const UNAVAILABLE = 'Local storage unavailable; could not save or load. Wheel still works.';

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

function isValidConfig(value: unknown): value is WheelConfig {
  if (!value || typeof value !== 'object') return false;
  const config = value as Partial<WheelConfig>;
  if (config.version !== CONFIG_VERSION) return false;
  if (!Array.isArray(config.options)) return false;
  if (
    config.options.some(
      (option) =>
        !option ||
        typeof option.label !== 'string' ||
        option.label.length === 0 ||
        (option.weight !== undefined && (!Number.isFinite(option.weight) || option.weight <= 0)),
    )
  ) {
    return false;
  }
  if (config.theme !== 'light' && config.theme !== 'dark') return false;
  if (typeof config.muted !== 'boolean') return false;
  return true;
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
        const parsed: unknown = JSON.parse(raw);
        if (!isValidConfig(parsed)) {
          const version = (parsed as { version?: unknown } | null)?.version;
          return { value: null, warning: version === undefined || version === CONFIG_VERSION ? UNREADABLE : OLD_VERSION };
        }
        return { value: parsed };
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
