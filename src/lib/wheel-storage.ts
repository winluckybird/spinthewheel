import {
  DEFAULT_SPIN_BEHAVIOR,
  SPIN_EASINGS,
  type SpinBehavior,
  type SpinEasing,
  type WheelOption,
  type WheelTheme,
} from './wheel-engine';
import {
  CONTROL_CHARS,
  escapeLabel,
  lastUnescapedPipe,
  MAX_LABEL_LENGTH,
  MAX_OPTION_LINES,
  parsePositiveWeight,
  unescapeLabel,
} from './wheel-primitives';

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

const MAX_OPTIONS = MAX_OPTION_LINES;
const MAX_DURATION = 5000;
const MAX_REVOLUTIONS = 5;

export interface OptionsTextResult {
  options: WheelOption[];
  warnings: string[];
}

function keyFor(namespace: string): string {
  return `spin-the-wheel:${namespace}`;
}

export function parseOptionsTextWithWarnings(text: string): OptionsTextResult {
  const lines = text.split(/\r\n|\r|\n/);
  const warnings: string[] = [];
  const options: WheelOption[] = [];
  const skippedLines = Math.max(0, lines.length - MAX_OPTION_LINES);

  for (const [offset, line] of lines.slice(0, MAX_OPTION_LINES).entries()) {
    const lineNumber = offset + 1;
    const trimmed = line.trim();
    if (!trimmed) continue;

    const separator = lastUnescapedPipe(trimmed);
    let label: string;
    let weight: number | undefined;
    if (separator !== -1) {
      label = unescapeLabel(trimmed.slice(0, separator).trim());
      const rawWeight = trimmed.slice(separator + 1).trim();
      const parsedWeight = rawWeight.length > 0 ? parsePositiveWeight(rawWeight) : undefined;
      if (rawWeight.length > 0 && parsedWeight === null) {
        warnings.push(`Line ${lineNumber}: weight for "${label}" must be a positive number.`);
        continue;
      }
      weight = parsedWeight ?? undefined;
    } else {
      label = unescapeLabel(trimmed);
    }

    if (label.length === 0) continue;
    if (label.length > MAX_LABEL_LENGTH) {
      warnings.push(`Line ${lineNumber}: label exceeds ${MAX_LABEL_LENGTH} characters and was skipped.`);
      continue;
    }
    if (CONTROL_CHARS.test(label)) {
      warnings.push(`Line ${lineNumber}: label contains unsupported control characters and was skipped.`);
      continue;
    }
    options.push({ label, ...(weight === undefined ? {} : { weight }) });
  }

  if (skippedLines > 0) {
    warnings.push(`Only the first ${MAX_OPTION_LINES} lines were kept; ${skippedLines} lines were skipped.`);
  }
  return { options, warnings };
}

export function parseOptionsText(text: string): WheelOption[] {
  return parseOptionsTextWithWarnings(text).options;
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

export const WHEEL_CATALOG_VERSION = 1;
export const DEFAULT_WHEEL_NAME = 'My wheel';
export const MAX_WHEELS = 50;
const MAX_WHEEL_NAME_LENGTH = 60;
const MAX_WHEEL_ID_LENGTH = 64;

export const UNREADABLE_WHEEL_LIST = 'Saved wheels were unreadable; starting with the current wheel.';
export const INVALID_WHEEL_NAME = 'Enter a wheel name (1–60 characters).';
export const DUPLICATE_WHEEL_NAME = 'A wheel with that name already exists.';
export const LAST_WHEEL_WARNING = 'Cannot delete the last saved wheel; rename it instead.';
const TOO_MANY_WHEELS = 'Cannot save more than 50 wheels.';

export interface NamedWheel {
  id: string;
  name: string;
  config: WheelConfig;
}

export interface NamedWheelCatalog {
  version: 1;
  wheels: NamedWheel[];
  activeId: string;
}

export interface NamedWheelCatalogResult {
  catalog: NamedWheelCatalog | null;
  warning?: string;
  migrated?: boolean;
}

export type NamedWheelStateResult = StorageResult<NamedWheelCatalog>;

export function normalizeWheelName(raw: string): string | null {
  const name = raw.trim();
  if (name.length === 0 || name.length > MAX_WHEEL_NAME_LENGTH || CONTROL_CHARS.test(name)) return null;
  return name;
}

function copyConfig(config: WheelConfig): WheelConfig {
  return {
    version: CONFIG_VERSION,
    options: config.options.map(copyOption),
    theme: config.theme,
    muted: config.muted,
    spinBehavior: { ...config.spinBehavior },
    noRepeat: config.noRepeat,
    largeText: config.largeText,
  };
}

function copyCatalog(catalog: NamedWheelCatalog): NamedWheelCatalog {
  return {
    version: WHEEL_CATALOG_VERSION,
    wheels: catalog.wheels.map((wheel) => ({
      id: wheel.id,
      name: wheel.name,
      config: copyConfig(wheel.config),
    })),
    activeId: catalog.activeId,
  };
}

function nextWheelId(catalog: NamedWheelCatalog): string {
  const used = new Set(catalog.wheels.map((wheel) => wheel.id));
  let index = 1;
  while (used.has(`wheel-${index}`)) index += 1;
  return `wheel-${index}`;
}

export function createInitialWheelCatalog(config: WheelConfig, name = DEFAULT_WHEEL_NAME): NamedWheelCatalog {
  const id = 'wheel-1';
  return {
    version: WHEEL_CATALOG_VERSION,
    wheels: [{ id, name: normalizeWheelName(name) ?? DEFAULT_WHEEL_NAME, config: copyConfig(config) }],
    activeId: id,
  };
}

export function parseNamedWheelCatalog(value: unknown): NamedWheelCatalogResult {
  const invalid: NamedWheelCatalogResult = { catalog: null, warning: UNREADABLE_WHEEL_LIST };
  if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid;
  const raw = value as Record<string, unknown>;
  if (
    raw.version !== WHEEL_CATALOG_VERSION ||
    !Array.isArray(raw.wheels) ||
    raw.wheels.length === 0 ||
    raw.wheels.length > MAX_WHEELS ||
    typeof raw.activeId !== 'string'
  ) {
    return invalid;
  }

  const wheels: NamedWheel[] = [];
  const ids = new Set<string>();
  const names = new Set<string>();
  for (const item of raw.wheels) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return invalid;
    const entry = item as Record<string, unknown>;
    if (
      typeof entry.id !== 'string' ||
      entry.id.length === 0 ||
      entry.id.length > MAX_WHEEL_ID_LENGTH ||
      ids.has(entry.id)
    ) {
      return invalid;
    }
    if (typeof entry.name !== 'string') return invalid;
    const name = normalizeWheelName(entry.name);
    if (!name || names.has(name.toLowerCase())) return invalid;
    const parsed = parseWheelConfig(entry.config);
    if (!parsed.value || parsed.migrated || parsed.warning) return invalid;
    ids.add(entry.id);
    names.add(name.toLowerCase());
    wheels.push({ id: entry.id, name, config: parsed.value });
  }
  if (!ids.has(raw.activeId)) return invalid;
  return { catalog: { version: WHEEL_CATALOG_VERSION, wheels, activeId: raw.activeId } };
}

export function addNamedWheel(
  catalog: NamedWheelCatalog,
  name: string,
  config: WheelConfig,
): NamedWheelStateResult {
  const normalized = normalizeWheelName(name);
  if (!normalized) return { value: null, warning: INVALID_WHEEL_NAME };
  if (catalog.wheels.length >= MAX_WHEELS) return { value: null, warning: TOO_MANY_WHEELS };
  if (catalog.wheels.some((wheel) => wheel.name.toLowerCase() === normalized.toLowerCase())) {
    return { value: null, warning: DUPLICATE_WHEEL_NAME };
  }
  const id = nextWheelId(catalog);
  const updated = copyCatalog(catalog);
  updated.wheels.push({ id, name: normalized, config: copyConfig(config) });
  updated.activeId = id;
  return { value: updated };
}

export function renameNamedWheel(
  catalog: NamedWheelCatalog,
  id: string,
  name: string,
): NamedWheelStateResult {
  const normalized = normalizeWheelName(name);
  if (!normalized) return { value: null, warning: INVALID_WHEEL_NAME };
  if (!catalog.wheels.some((wheel) => wheel.id === id)) return { value: null, warning: UNREADABLE_WHEEL_LIST };
  if (
    catalog.wheels.some(
      (wheel) => wheel.id !== id && wheel.name.toLowerCase() === normalized.toLowerCase(),
    )
  ) {
    return { value: null, warning: DUPLICATE_WHEEL_NAME };
  }
  const updated = copyCatalog(catalog);
  updated.wheels.find((wheel) => wheel.id === id)!.name = normalized;
  return { value: updated };
}

export function selectNamedWheel(catalog: NamedWheelCatalog, id: string): NamedWheelStateResult {
  if (!catalog.wheels.some((wheel) => wheel.id === id)) return { value: null, warning: UNREADABLE_WHEEL_LIST };
  const updated = copyCatalog(catalog);
  updated.activeId = id;
  return { value: updated };
}

export function deleteNamedWheel(catalog: NamedWheelCatalog, id: string): NamedWheelStateResult {
  if (catalog.wheels.length <= 1) return { value: null, warning: LAST_WHEEL_WARNING };
  const index = catalog.wheels.findIndex((wheel) => wheel.id === id);
  if (index === -1) return { value: null, warning: UNREADABLE_WHEEL_LIST };
  const updated = copyCatalog(catalog);
  updated.wheels.splice(index, 1);
  if (updated.activeId === id) {
    updated.activeId = updated.wheels[Math.min(index, updated.wheels.length - 1)]!.id;
  }
  return { value: updated };
}

export function updateNamedWheelConfig(catalog: NamedWheelCatalog, config: WheelConfig): NamedWheelCatalog {
  const updated = copyCatalog(catalog);
  const active = updated.wheels.find((wheel) => wheel.id === updated.activeId);
  if (active) active.config = copyConfig(config);
  return updated;
}

function parseJsonOrNull(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function createNamedWheelStorage(namespace: string) {
  const catalogKey = keyFor(`${namespace}:wheels`);
  const legacy = createWheelStorage(namespace);

  function readRaw(key: string): StorageResult<string | null> {
    return withStore<string | null>((store) => ({ value: store.getItem(key) }), UNAVAILABLE);
  }

  return {
    load(): NamedWheelCatalogResult {
      const rawCatalog = readRaw(catalogKey);
      if (rawCatalog.warning) return { catalog: null, warning: rawCatalog.warning };
      if (rawCatalog.value) {
        const parsed = parseNamedWheelCatalog(parseJsonOrNull(rawCatalog.value));
        if (parsed.catalog) return parsed;
        const fallback = legacy.load();
        if (fallback.value) {
          return {
            catalog: createInitialWheelCatalog(fallback.value),
            warning: UNREADABLE_WHEEL_LIST,
            migrated: true,
          };
        }
        return { catalog: null, warning: UNREADABLE_WHEEL_LIST };
      }
      const loaded = legacy.load();
      if (loaded.value) {
        return {
          catalog: createInitialWheelCatalog(loaded.value),
          warning: loaded.warning,
          migrated: loaded.migrated,
        };
      }
      return { catalog: null, warning: loaded.warning };
    },

    save(catalog: NamedWheelCatalog): StorageResult<null> {
      const active = catalog.wheels.find((wheel) => wheel.id === catalog.activeId);
      if (!active) return { value: null, warning: UNREADABLE_WHEEL_LIST };
      return withStore<null>((store) => {
        store.setItem(catalogKey, JSON.stringify(catalog));
        store.setItem(keyFor(namespace), JSON.stringify(active.config));
        return { value: null };
      }, UNAVAILABLE);
    },
  };
}
