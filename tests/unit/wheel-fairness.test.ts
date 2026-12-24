import { describe, expect, it } from 'vitest';
import { runDistributionSelfTest } from '../../src/lib/wheel-fairness';
import type { RandomSource } from '../../src/lib/wheel-engine';

function sequenceRandom(values: readonly number[]): RandomSource {
  let index = 0;
  return () => values[index++ % values.length]!;
}

describe('runDistributionSelfTest', () => {
  it('distributes equal-weight options evenly and reports zero chi-square', () => {
    const random = sequenceRandom([0.1, 0.35, 0.6, 0.85]);
    const result = runDistributionSelfTest(
      [{ label: 'A' }, { label: 'B' }, { label: 'C' }, { label: 'D' }],
      400,
      random,
    );

    expect(result.samples).toBe(400);
    expect(result.buckets.map((bucket) => bucket.count)).toEqual([100, 100, 100, 100]);
    expect(result.buckets.map((bucket) => bucket.expectedShare)).toEqual([0.25, 0.25, 0.25, 0.25]);
    expect(result.chiSquare).toBe(0);
    expect(result.degreesOfFreedom).toBe(3);
  });

  it('uses the weighted mapping for expected shares and hits', () => {
    const random = sequenceRandom([0.1, 0.5]);
    const result = runDistributionSelfTest(
      [{ label: 'A', weight: 1 }, { label: 'B', weight: 3 }],
      400,
      random,
    );

    expect(result.buckets.map((bucket) => bucket.expectedShare)).toEqual([0.25, 0.75]);
    expect(result.buckets.map((bucket) => bucket.count)).toEqual([200, 200]);
    expect(result.chiSquare).toBeCloseTo((200 - 100) ** 2 / 100 + (200 - 300) ** 2 / 300, 10);
    expect(result.degreesOfFreedom).toBe(1);
  });

  it('computes chi-square from a known worked example and reports the largest deviation', () => {
    const random = sequenceRandom([
      ...Array<number>(30).fill(0.1),
      ...Array<number>(20).fill(0.35),
      ...Array<number>(25).fill(0.6),
      ...Array<number>(25).fill(0.85),
    ]);
    const result = runDistributionSelfTest(
      [{ label: 'A' }, { label: 'B' }, { label: 'C' }, { label: 'D' }],
      100,
      random,
    );

    expect(result.buckets.map((bucket) => bucket.count)).toEqual([30, 20, 25, 25]);
    expect(result.chiSquare).toBeCloseTo(2, 10);
    expect(result.degreesOfFreedom).toBe(3);
    expect(result.buckets[0]!.deviation).toBeCloseTo(0.05, 10);
    expect(result.maxDeviation).toBeCloseTo(0.05, 10);
  });

  it('excludes zero-weight options from expected draws and chi-square', () => {
    const random = sequenceRandom([0.1, 0.6]);
    const result = runDistributionSelfTest(
      [{ label: 'A' }, { label: 'B', weight: 0 }, { label: 'C' }],
      100,
      random,
    );

    expect(result.buckets[1]!.expectedShare).toBe(0);
    expect(result.buckets[1]!.count).toBe(0);
    expect(result.buckets[1]!.deviation).toBe(0);
    expect(result.degreesOfFreedom).toBe(1);
    expect(result.chiSquare).toBeCloseTo(0, 10);
  });

  it('rejects empty options and non-positive sample counts', () => {
    expect(() => runDistributionSelfTest([], 100, () => 0)).toThrow();
    expect(() => runDistributionSelfTest([{ label: 'A' }], 0, () => 0)).toThrow();
    expect(() => runDistributionSelfTest([{ label: 'A' }], 1.5, () => 0)).toThrow();
  });
});
