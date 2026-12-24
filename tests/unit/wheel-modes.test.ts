import { describe, expect, it } from 'vitest';
import {
  applyActionMode,
  formatAccumulationCounts,
  resetEliminationOptions,
  type WheelActionMode,
} from '../../src/lib/wheel-modes';
import type { WheelOption } from '../../src/lib/wheel-engine';

const options: WheelOption[] = [{ label: 'Alice' }, { label: 'Bob', weight: 2 }, { label: 'Charlie' }];

describe('action mode state transitions', () => {
  it('keeps options and counts unchanged in normal mode', () => {
    const result = applyActionMode('normal', options, 0, { Alice: 3 });

    expect(result.options).toEqual(options);
    expect(result.counts).toEqual({ Alice: 3 });
    expect(result.removed).toBe(false);
    expect(result.winnerCount).toBe(3);
  });

  it('removes the winning option in elimination mode without changing counts', () => {
    const result = applyActionMode('elimination', options, 1, { Alice: 3 });

    expect(result.options).toEqual([{ label: 'Alice' }, { label: 'Charlie' }]);
    expect(result.counts).toEqual({ Alice: 3 });
    expect(result.removed).toBe(true);
    expect(result.winnerCount).toBe(0);
    expect(options).toHaveLength(3);
  });

  it('increments the winner count in accumulation mode and keeps all options', () => {
    const first = applyActionMode('accumulation', options, 0, {});
    expect(first.options).toEqual(options);
    expect(first.counts).toEqual({ Alice: 1 });
    expect(first.winnerCount).toBe(1);
    expect(first.removed).toBe(false);

    const second = applyActionMode('accumulation', options, 0, first.counts);
    expect(second.counts).toEqual({ Alice: 2 });
    expect(second.winnerCount).toBe(2);
    expect(first.counts).toEqual({ Alice: 1 });
  });

  it('ignores out-of-range winner indices', () => {
    for (const mode of ['normal', 'elimination', 'accumulation'] as WheelActionMode[]) {
      expect(applyActionMode(mode, options, 9, {})).toEqual({
        options,
        counts: {},
        removed: false,
        winnerCount: 0,
      });
    }
  });

  it('restores the original option list when an elimination round is reset', () => {
    const after = applyActionMode('elimination', options, 1, {}).options;
    expect(resetEliminationOptions(after, options)).toEqual(options);
    expect(after).toEqual([{ label: 'Alice' }, { label: 'Charlie' }]);
  });

  it('formats per-item accumulation counts for the results area', () => {
    const summary = formatAccumulationCounts(options, { Alice: 2, Bob: 1 });
    expect(summary).toBe('Alice ×2, Bob ×1, Charlie ×0');
  });

  it('caps the accumulation summary for long lists', () => {
    const longOptions = Array.from({ length: 12 }, (_, index) => ({ label: `Item ${index + 1}` }));
    const summary = formatAccumulationCounts(longOptions, { 'Item 12': 4 });
    expect(summary).toContain('Item 12 ×4');
    expect(summary).toContain('…');
    expect(summary).not.toContain('Item 9');
  });
});
