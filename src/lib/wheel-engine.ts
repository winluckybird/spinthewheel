import { Wheel } from 'spin-wheel';
import {
  createSectorPalette,
  formatWheelLabel,
  LARGE_TEXT_MIN_LABEL_FONT_SIZE,
  MIN_LABEL_FONT_SIZE,
  resolveWheelLabelFont,
  WHEEL_BASE_CANVAS_SIZE,
} from './wheel-presentation';

export type RandomSource = () => number;
export type WheelTheme = 'light' | 'dark';

export interface WheelOption {
  label: string;
  weight?: number;
}

export interface SpinResult {
  index: number;
  option: WheelOption;
}

export type ResultListener = (result: SpinResult) => void;
export type CurrentIndexListener = (index: number) => void;
export type RoundResetListener = () => void;
export type SpinEasing = 'smooth' | 'linear' | 'dramatic';
export type SpinDirection = 1 | -1;

export interface SpinBehavior {
  duration: number;
  revolutions: number;
  easing: SpinEasing;
  direction: SpinDirection;
}

export const DEFAULT_SPIN_BEHAVIOR: SpinBehavior = {
  duration: 1000,
  revolutions: 2,
  easing: 'smooth',
  direction: 1,
};

export const SPIN_EASINGS: Record<SpinEasing, (n: number) => number> = {
  smooth: (n) => Math.sin((n * Math.PI) / 2),
  linear: (n) => n,
  dramatic: (n) => 1 - (1 - n) ** 4,
};

export function normalizeSpinBehavior(behavior: Partial<SpinBehavior> = {}): SpinBehavior {
  const duration = Number.isFinite(behavior.duration)
    ? Math.min(5000, Math.max(0, behavior.duration!))
    : DEFAULT_SPIN_BEHAVIOR.duration;
  const revolutions = Number.isFinite(behavior.revolutions)
    ? Math.min(5, Math.max(0, behavior.revolutions!))
    : DEFAULT_SPIN_BEHAVIOR.revolutions;
  const easing = behavior.easing !== undefined && behavior.easing in SPIN_EASINGS
    ? behavior.easing
    : DEFAULT_SPIN_BEHAVIOR.easing;
  const direction: SpinDirection = behavior.direction === -1 ? -1 : 1;
  return { duration, revolutions, easing, direction };
}

export function resolveSpinBehavior(behavior: SpinBehavior, reducedMotion: boolean): SpinBehavior {
  return reducedMotion ? { ...behavior, duration: 0, revolutions: 0 } : behavior;
}

export interface WheelEngine {
  setOptions(options: WheelOption[]): void;
  getOptions(): readonly WheelOption[];
  getPointerAngle(): number;
  setNoRepeat(enabled: boolean): void;
  removeOption(index: number): void;
  setSpinBehavior(behavior: Partial<SpinBehavior>): void;
  getSpinBehavior(): SpinBehavior;
  spin(): SpinResult;
  subscribe(listener: ResultListener): () => void;
  onCurrentIndexChange(listener: CurrentIndexListener): () => void;
  onRoundReset(listener: RoundResetListener): () => void;
  setTheme(theme: WheelTheme): void;
  setLargeText(enabled: boolean): void;
  destroy(): void;
}

export interface WheelEngineConfig {
  random?: RandomSource;
  container?: HTMLElement;
  theme?: WheelTheme;
  spinBehavior?: Partial<SpinBehavior>;
  reducedMotion?: boolean;
}

export const WHEEL_THEMES: Record<WheelTheme, { backgrounds: string[]; labelColors: string[] }> = {
  light: {
    backgrounds: ['#FFEDD5', '#DBEAFE', '#FEF3C7', '#DCFCE7'],
    labelColors: ['#0F172A'],
  },
  dark: {
    backgrounds: ['#7C2D12', '#1E3A8A', '#14532D', '#581C87'],
    labelColors: ['#F8FAFC'],
  },
};

function relativeLuminance(hex: string): number {
  const channels = [1, 3, 5].map((position) => {
    const channel = parseInt(hex.slice(position, position + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function contrastRatio(foreground: string, background: string): number {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

export function secureRandom(): number {
  const cryptoObject = globalThis.crypto;
  if (cryptoObject && typeof cryptoObject.getRandomValues === 'function') {
    const values = new Uint32Array(1);
    cryptoObject.getRandomValues(values);
    return values[0] / 0x100000000;
  }
  return Math.random();
}

export function weightedPickIndex(weights: readonly number[], random: RandomSource = secureRandom): number {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (total <= 0) throw new Error('Total weight must be greater than zero');

  const raw = random();
  const value = Math.max(0, Math.min(Number.isFinite(raw) ? raw : 0, 0.999999999999999)) * total;

  let cumulative = 0;
  for (let position = 0; position < weights.length; position += 1) {
    cumulative += weights[position]!;
    if (value < cumulative) return position;
  }
  return weights.length - 1;
}

export function createWheelEngine(config: WheelEngineConfig = {}): WheelEngine {
  const random = config.random ?? secureRandom;
  let options: WheelOption[] = [];
  const listeners = new Set<ResultListener>();
  const indexListeners = new Set<CurrentIndexListener>();
  const roundResetListeners = new Set<RoundResetListener>();
  let destroyed = false;
  let pendingSpinResult: SpinResult | null = null;
  let noRepeat = false;
  let drawnIndices = new Set<number>();
  let currentTheme: WheelTheme = config.theme ?? 'light';
  let spinBehavior = normalizeSpinBehavior(config.spinBehavior);

  function reducedMotionEnabled(): boolean {
    if (config.reducedMotion !== undefined) return config.reducedMotion;
    const view = config.container?.ownerDocument.defaultView ?? (typeof window !== 'undefined' ? window : null);
    return Boolean(view?.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  }

  function syncPalette(theme: WheelTheme): void {
    if (!wheel) return;
    const { backgrounds, labelColor } = createSectorPalette(theme, wheel.items.length);
    wheel.itemBackgroundColors = backgrounds;
    wheel.itemLabelColors = [labelColor];
  }

  let wheel: Wheel | null = null;
  if (config.container) {
    wheel = new Wheel(config.container, {
      items: [],
      isInteractive: true,
      pointerAngle: 0,
      itemLabelFont: resolveWheelLabelFont(config.container),
      itemBackgroundColors: WHEEL_THEMES[currentTheme].backgrounds,
      itemLabelColors: WHEEL_THEMES[currentTheme].labelColors,
    });
    wheel.onCurrentIndexChange = (event: { currentIndex: number }) => {
      if (!pendingSpinResult || event.currentIndex < 0) return;
      for (const listener of indexListeners) listener(event.currentIndex);
    };
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => wheel?.refresh());
    }
    wheel.onRest = () => {
      if (!wheel) return;
      const result = pendingSpinResult;
      if (result) {
        pendingSpinResult = null;
        emit(result);
        return;
      }
      const index = wheel.getCurrentIndex();
      const option = options[index];
      if (option) emit({ index, option });
    };
  }

  function assertActive(): void {
    if (destroyed) throw new Error('Wheel engine has been destroyed');
  }

  function emit(result: SpinResult): void {
    for (const listener of listeners) listener(result);
  }

  function syncWheelItems(): void {
    if (!wheel) return;
    const labelMaxWidth =
      (WHEEL_BASE_CANVAS_SIZE * wheel.radius / 2) *
      (wheel.itemLabelRadius - wheel.itemLabelRadiusMax) *
      (wheel.itemLabelAlign === 'center' ? 2 : 1);
    const minFontSize = wheel.itemLabelFontSizeMax > 100 ? LARGE_TEXT_MIN_LABEL_FONT_SIZE : MIN_LABEL_FONT_SIZE;
    const sectorAngleDeg = options.length > 0 ? 360 / options.length : 360;
    wheel.items = options.map((option) => ({
      label: formatWheelLabel(option.label, { maxWidth: labelMaxWidth, minFontSize, sectorAngleDeg }),
      weight: option.weight,
    }));
    syncPalette(currentTheme);
  }

  function pickIndex(): number {
    if (options.length === 0) throw new Error('Cannot spin without options');

    let candidates = options.map((_, index) => index).filter((index) => !drawnIndices.has(index));
    let resetRound = false;
    if (candidates.length === 0) {
      drawnIndices.clear();
      candidates = options.map((_, index) => index);
      resetRound = noRepeat;
    }

    const weights = candidates.map((index) => Math.max(0, options[index].weight ?? 1));
    const index = candidates[weightedPickIndex(weights, random)]!;
    if (noRepeat) drawnIndices.add(index);
    if (resetRound) {
      for (const listener of roundResetListeners) listener();
    }
    return index;
  }

  return {
    setOptions(nextOptions): void {
      assertActive();
      options = [...nextOptions];
      drawnIndices.clear();
      syncWheelItems();
    },

    getOptions(): readonly WheelOption[] {
      assertActive();
      return options;
    },

    getPointerAngle(): number {
      assertActive();
      return wheel?.pointerAngle ?? 0;
    },

    setNoRepeat(enabled): void {
      assertActive();
      noRepeat = enabled;
      drawnIndices.clear();
      // Disable pointer drag so no-repeat picks stay routed through pickIndex();
      // canvas click, Space/Enter on Spin and Ctrl+Enter remain fully interactive.
      if (wheel) wheel.isInteractive = !enabled;
    },

    removeOption(index): void {
      assertActive();
      if (index < 0 || index >= options.length) return;

      options.splice(index, 1);
      const nextDrawn = new Set<number>();
      for (const drawnIndex of drawnIndices) {
        if (drawnIndex === index) continue;
        nextDrawn.add(drawnIndex > index ? drawnIndex - 1 : drawnIndex);
      }
      drawnIndices = nextDrawn;

      syncWheelItems();
    },

    spin(): SpinResult {
      assertActive();
      const index = pickIndex();
      const result: SpinResult = { index, option: options[index] };
      if (wheel) {
        pendingSpinResult = result;
        const effective = resolveSpinBehavior(spinBehavior, reducedMotionEnabled());
        wheel.spinToItem(
          index,
          effective.duration,
          true,
          effective.revolutions,
          effective.direction,
          SPIN_EASINGS[effective.easing],
        );
      } else {
        emit(result);
      }
      return result;
    },

    setSpinBehavior(behavior): void {
      assertActive();
      spinBehavior = normalizeSpinBehavior({ ...spinBehavior, ...behavior });
    },

    getSpinBehavior(): SpinBehavior {
      assertActive();
      return { ...spinBehavior };
    },

    subscribe(listener): () => void {
      assertActive();
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    onCurrentIndexChange(listener): () => void {
      assertActive();
      indexListeners.add(listener);
      return () => indexListeners.delete(listener);
    },

    onRoundReset(listener): () => void {
      assertActive();
      roundResetListeners.add(listener);
      return () => roundResetListeners.delete(listener);
    },

    setTheme(theme): void {
      assertActive();
      currentTheme = theme;
      syncPalette(theme);
    },

    setLargeText(enabled): void {
      assertActive();
      if (!wheel) return;
      wheel.itemLabelFontSizeMax = enabled ? 130 : 100;
      syncWheelItems();
    },

    destroy(): void {
      listeners.clear();
      indexListeners.clear();
      roundResetListeners.clear();
      options = [];
      wheel?.remove();
      wheel = null;
      destroyed = true;
    },
  };
}
