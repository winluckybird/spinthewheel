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

const VERSION = 1;
const UNREADABLE = 'Saved wheel data was unreadable; starting fresh.';
const UNAVAILABLE = 'Could not save locally; wheel still works.';

export function storageKey(namespace: string): string {
  return `spin-the-wheel:v${VERSION}:${namespace}`;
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
  if (config.version !== VERSION) return false;
  if (!Array.isArray(config.options)) return false;
  if (config.options.some((option) => !option || typeof option.label !== 'string')) return false;
  if (config.theme !== 'light' && config.theme !== 'dark') return false;
  if (typeof config.muted !== 'boolean') return false;
  return true;
}

export function createWheelStorage(namespace: string) {
  const key = storageKey(namespace);

  function getStore(): Storage | null {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  }

  return {
    load(): StorageResult<WheelConfig> {
      const store = getStore();
      if (!store) return { value: null, warning: UNAVAILABLE };
      try {
        const raw = store.getItem(key);
        if (!raw) return { value: null };
        const parsed: unknown = JSON.parse(raw);
        if (!isValidConfig(parsed)) return { value: null, warning: UNREADABLE };
        return { value: parsed };
      } catch {
        return { value: null, warning: UNREADABLE };
      }
    },

    save(config: WheelConfig): StorageResult<null> {
      const store = getStore();
      if (!store) return { value: null, warning: UNAVAILABLE };
      try {
        store.setItem(key, JSON.stringify(config));
        return { value: null };
      } catch {
        return { value: null, warning: UNAVAILABLE };
      }
    },
  };
}
