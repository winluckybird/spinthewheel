import { secureRandom, weightedPickIndex, type RandomSource, type WheelOption } from './wheel-engine';

export interface FairnessBucket {
  label: string;
  weight: number;
  expectedShare: number;
  count: number;
  share: number;
  deviation: number;
}

export interface FairnessDistribution {
  samples: number;
  buckets: FairnessBucket[];
  chiSquare: number;
  degreesOfFreedom: number;
  maxDeviation: number;
}

export function runDistributionSelfTest(
  options: readonly WheelOption[],
  samples: number,
  random: RandomSource = secureRandom,
): FairnessDistribution {
  if (options.length === 0) throw new Error('Cannot run self-test without options');
  if (!Number.isInteger(samples) || samples <= 0) throw new Error('Sample count must be a positive integer');

  const weights = options.map((option) => Math.max(0, option.weight ?? 1));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (total <= 0) throw new Error('Total weight must be greater than zero');

  const counts = new Array<number>(options.length).fill(0);
  for (let sample = 0; sample < samples; sample += 1) {
    counts[weightedPickIndex(weights, random)]! += 1;
  }

  let chiSquare = 0;
  let positiveExpected = 0;
  let maxDeviation = 0;
  const buckets: FairnessBucket[] = options.map((option, index) => {
    const expectedShare = weights[index]! / total;
    const share = counts[index]! / samples;
    const deviation = share - expectedShare;
    maxDeviation = Math.max(maxDeviation, Math.abs(deviation));
    if (expectedShare > 0) {
      positiveExpected += 1;
      const expectedCount = expectedShare * samples;
      chiSquare += (counts[index]! - expectedCount) ** 2 / expectedCount;
    }
    return {
      label: option.label,
      weight: weights[index]!,
      expectedShare,
      count: counts[index]!,
      share,
      deviation,
    };
  });

  return {
    samples,
    buckets,
    chiSquare,
    degreesOfFreedom: Math.max(0, positiveExpected - 1),
    maxDeviation,
  };
}
