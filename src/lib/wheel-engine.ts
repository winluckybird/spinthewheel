export type RandomSource = () => number;

export interface WheelOption {
  label: string;
  weight?: number;
  value?: unknown;
}

export interface SpinResult {
  index: number;
  option: WheelOption;
}

export type ResultListener = (result: SpinResult) => void;

export interface WheelEngine {
  setOptions(options: WheelOption[]): void;
  getOptions(): readonly WheelOption[];
  spin(): SpinResult;
  subscribe(listener: ResultListener): () => void;
  destroy(): void;
}

export interface WheelEngineConfig {
  random?: RandomSource;
}

export function createWheelEngine(config: WheelEngineConfig = {}): WheelEngine {
  const random = config.random ?? Math.random;
  let options: WheelOption[] = [];
  const listeners = new Set<ResultListener>();
  let destroyed = false;

  function pickIndex(): number {
    if (options.length === 0) throw new Error('Cannot spin without options');

    const weights = options.map((option) => Math.max(0, option.weight ?? 1));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    if (total <= 0) throw new Error('Total weight must be greater than zero');

    const raw = random();
    const value = Math.max(0, Math.min(Number.isFinite(raw) ? raw : 0, 0.999999999999999)) * total;

    let cumulative = 0;
    for (let index = 0; index < weights.length; index += 1) {
      cumulative += weights[index];
      if (value < cumulative) return index;
    }
    return weights.length - 1;
  }

  function assertActive(): void {
    if (destroyed) throw new Error('Wheel engine has been destroyed');
  }

  return {
    setOptions(nextOptions): void {
      assertActive();
      options = [...nextOptions];
    },

    getOptions(): readonly WheelOption[] {
      assertActive();
      return options;
    },

    spin(): SpinResult {
      assertActive();
      const index = pickIndex();
      const result: SpinResult = { index, option: options[index] };
      for (const listener of listeners) listener(result);
      return result;
    },

    subscribe(listener): () => void {
      assertActive();
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    destroy(): void {
      listeners.clear();
      options = [];
      destroyed = true;
    },
  };
}
