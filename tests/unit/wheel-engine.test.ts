import { describe, expect, it, vi } from 'vitest';
import {
  createWheelEngine,
  DEFAULT_SPIN_BEHAVIOR,
  normalizeSpinBehavior,
  resolveSpinBehavior,
  type WheelOption,
} from '../../src/lib/wheel-engine';

const options: WheelOption[] = [
  { label: 'Alice' },
  { label: 'Bob' },
];

describe('WheelEngine public contract', () => {
  it('uses the injected random source to pick a deterministic winner', () => {
    const engine = createWheelEngine({ random: () => 0 });
    engine.setOptions(options);

    expect(engine.spin().option.label).toBe('Alice');
  });

  it('respects weights when picking a winner', () => {
    const engine = createWheelEngine({ random: () => 0.5 });
    engine.setOptions([
      { label: 'Alice', weight: 1 },
      { label: 'Bob', weight: 3 },
    ]);

    expect(engine.spin().option.label).toBe('Bob');
  });

  it('notifies subscribers once per spin and stops after unsubscribe', () => {
    const listener = vi.fn();
    const engine = createWheelEngine({ random: () => 0.99 });
    engine.setOptions(options);
    const unsubscribe = engine.subscribe(listener);

    const result = engine.spin();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(result);

    unsubscribe();
    engine.spin();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('returns the selected index alongside the option', () => {
    const engine = createWheelEngine({ random: () => 0.99 });
    engine.setOptions(options);

    expect(engine.spin().index).toBe(1);
  });

  it('avoids repeats within a round and starts a new round after all options are drawn', () => {
    const random = vi
      .fn()
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0)
      .mockReturnValueOnce(0);
    const engine = createWheelEngine({ random });
    engine.setOptions([{ label: 'Alice' }, { label: 'Bob' }, { label: 'Charlie' }]);
    engine.setNoRepeat(true);

    expect(engine.spin().option.label).toBe('Alice');
    expect(engine.spin().option.label).toBe('Bob');
    expect(engine.spin().option.label).toBe('Charlie');
    expect(engine.spin().option.label).toBe('Alice');
  });

  it('does not draw an option after it has been removed', () => {
    const engine = createWheelEngine({ random: () => 0 });
    engine.setOptions([{ label: 'Alice' }, { label: 'Bob' }]);
    engine.removeOption(0);

    expect(engine.getOptions().map((option) => option.label)).toEqual(['Bob']);
    expect(engine.spin().option.label).toBe('Bob');
  });

  it('keeps a no-repeat round consistent after removing an option', () => {
    const random = vi.fn().mockReturnValueOnce(0).mockReturnValueOnce(0);
    const engine = createWheelEngine({ random });
    engine.setOptions([{ label: 'Alice' }, { label: 'Bob' }, { label: 'Charlie' }]);
    engine.setNoRepeat(true);

    expect(engine.spin().option.label).toBe('Alice');
    engine.removeOption(0);
    expect(engine.spin().option.label).toBe('Bob');
  });

  it('exposes the engine pointer angle as the single source of truth for the visual pointer', () => {
    const engine = createWheelEngine();
    expect(engine.getPointerAngle()).toBe(0);
  });

  it('normalizes spin behavior from explicit configuration', () => {
    expect(normalizeSpinBehavior({
      duration: 3200,
      revolutions: 4,
      easing: 'linear',
      direction: -1,
    })).toEqual({ duration: 3200, revolutions: 4, easing: 'linear', direction: -1 });
    expect(normalizeSpinBehavior({ duration: -500, revolutions: 99, easing: 'unknown' as 'smooth', direction: 0 as 1 }))
      .toEqual({ ...DEFAULT_SPIN_BEHAVIOR, duration: 0, revolutions: 5 });
  });

  it('skips the spin animation when reduced motion is requested', () => {
    const behavior = { duration: 5000, revolutions: 5, easing: 'dramatic' as const, direction: -1 as const };
    expect(resolveSpinBehavior(behavior, false)).toEqual(behavior);
    expect(resolveSpinBehavior(behavior, true)).toEqual({ ...behavior, duration: 0, revolutions: 0 });
  });

  it('exposes spin behavior updates while preserving the spin contract', () => {
    const listener = vi.fn();
    const engine = createWheelEngine({ random: () => 0 });
    engine.setOptions(options);
    engine.subscribe(listener);
    engine.setSpinBehavior({ duration: 2500, revolutions: 3, easing: 'dramatic', direction: -1 });

    expect(engine.getSpinBehavior()).toEqual({
      duration: 2500,
      revolutions: 3,
      easing: 'dramatic',
      direction: -1,
    });
    expect(engine.spin()).toEqual({ index: 0, option: options[0] });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('signals a no-repeat round reset only when all options have been drawn', () => {
    const onRoundReset = vi.fn();
    const engine = createWheelEngine({ random: () => 0 });
    engine.setOptions([{ label: 'Alice' }, { label: 'Bob' }]);
    engine.setNoRepeat(true);
    engine.onRoundReset(onRoundReset);

    engine.spin();
    engine.spin();
    expect(onRoundReset).not.toHaveBeenCalled();

    expect(engine.spin().option.label).toBe('Alice');
    expect(onRoundReset).toHaveBeenCalledTimes(1);

    engine.setNoRepeat(false);
    engine.spin();
    expect(onRoundReset).toHaveBeenCalledTimes(1);
  });
});
