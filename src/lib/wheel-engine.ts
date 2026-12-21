import { Wheel } from 'spin-wheel';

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

export interface WheelEngine {
  setOptions(options: WheelOption[]): void;
  getOptions(): readonly WheelOption[];
  setNoRepeat(enabled: boolean): void;
  removeOption(index: number): void;
  spin(): SpinResult;
  subscribe(listener: ResultListener): () => void;
  setTheme(theme: WheelTheme): void;
  setLargeText(enabled: boolean): void;
  destroy(): void;
}

export interface WheelEngineConfig {
  random?: RandomSource;
  container?: HTMLElement;
  theme?: WheelTheme;
}

const THEMES: Record<WheelTheme, { backgrounds: string[]; labels: string[] }> = {
  light: { backgrounds: ['#ffffff', '#e2e8f0'], labels: ['#0f172a'] },
  dark: { backgrounds: ['#0f172a', '#1e293b'], labels: ['#f8fafc'] },
};

function secureRandom(): number {
  const cryptoObject = globalThis.crypto;
  if (cryptoObject && typeof cryptoObject.getRandomValues === 'function') {
    const values = new Uint32Array(1);
    cryptoObject.getRandomValues(values);
    return values[0] / 0x100000000;
  }
  return Math.random();
}

export function createWheelEngine(config: WheelEngineConfig = {}): WheelEngine {
  const random = config.random ?? secureRandom;
  let options: WheelOption[] = [];
  const listeners = new Set<ResultListener>();
  let destroyed = false;
  let pendingSpinResult: SpinResult | null = null;
  let noRepeat = false;
  let drawnIndices = new Set<number>();

  let wheel: Wheel | null = null;
  if (config.container) {
    wheel = new Wheel(config.container, {
      items: [],
      isInteractive: true,
      pointerAngle: 0,
      itemBackgroundColors: THEMES[config.theme ?? 'light'].backgrounds,
      itemLabelColors: THEMES[config.theme ?? 'light'].labels,
    });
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
    if (wheel) wheel.items = options.map((option) => ({ label: option.label, weight: option.weight }));
  }

  function pickIndex(): number {
    if (options.length === 0) throw new Error('Cannot spin without options');

    let candidates = options.map((_, index) => index).filter((index) => !drawnIndices.has(index));
    if (candidates.length === 0) {
      drawnIndices.clear();
      candidates = options.map((_, index) => index);
    }

    const weights = candidates.map((index) => Math.max(0, options[index].weight ?? 1));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    if (total <= 0) throw new Error('Total weight must be greater than zero');

    const raw = random();
    const value = Math.max(0, Math.min(Number.isFinite(raw) ? raw : 0, 0.999999999999999)) * total;

    let cumulative = 0;
    for (let position = 0; position < candidates.length; position += 1) {
      cumulative += weights[position];
      if (value < cumulative) {
        const index = candidates[position];
        if (noRepeat) drawnIndices.add(index);
        return index;
      }
    }
    const index = candidates[candidates.length - 1];
    if (noRepeat) drawnIndices.add(index);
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

    setNoRepeat(enabled): void {
      assertActive();
      noRepeat = enabled;
      drawnIndices.clear();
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
        wheel.spinToItem(index, 900, true, 2, 1);
      } else {
        emit(result);
      }
      return result;
    },

    subscribe(listener): () => void {
      assertActive();
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    setTheme(theme): void {
      assertActive();
      if (!wheel) return;
      wheel.itemBackgroundColors = THEMES[theme].backgrounds;
      wheel.itemLabelColors = THEMES[theme].labels;
    },

    setLargeText(enabled): void {
      assertActive();
      if (!wheel) return;
      wheel.itemLabelFontSizeMax = enabled ? 130 : 100;
    },

    destroy(): void {
      listeners.clear();
      options = [];
      wheel?.remove();
      wheel = null;
      destroyed = true;
    },
  };
}
