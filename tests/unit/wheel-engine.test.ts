import { describe, expect, it, vi } from 'vitest';
import { createWheelEngine, type WheelOption } from '../../src/lib/wheel-engine';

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
});
