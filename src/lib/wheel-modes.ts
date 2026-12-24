import type { WheelOption } from './wheel-engine';

export type WheelActionMode = 'normal' | 'elimination' | 'accumulation';

export interface ModeState {
  options: WheelOption[];
  counts: Record<string, number>;
  removed: boolean;
  winnerCount: number;
}

const MAX_SUMMARY_ITEMS = 8;

export function applyActionMode(
  mode: WheelActionMode,
  options: readonly WheelOption[],
  winnerIndex: number,
  counts: Readonly<Record<string, number>>,
): ModeState {
  const winner = options[winnerIndex];
  if (!winner) {
    return { options: [...options], counts: { ...counts }, removed: false, winnerCount: 0 };
  }

  if (mode === 'elimination') {
    return {
      options: options.filter((_, index) => index !== winnerIndex),
      counts: { ...counts },
      removed: true,
      winnerCount: 0,
    };
  }

  if (mode === 'accumulation') {
    const nextCounts = { ...counts, [winner.label]: (counts[winner.label] ?? 0) + 1 };
    return {
      options: [...options],
      counts: nextCounts,
      removed: false,
      winnerCount: nextCounts[winner.label]!,
    };
  }

  return {
    options: [...options],
    counts: { ...counts },
    removed: false,
    winnerCount: counts[winner.label] ?? 0,
  };
}

export function resetEliminationOptions(
  _currentOptions: readonly WheelOption[],
  initialOptions: readonly WheelOption[],
): WheelOption[] {
  return [...initialOptions];
}

export function formatAccumulationCounts(
  options: readonly WheelOption[],
  counts: Readonly<Record<string, number>>,
): string {
  const ranked = options
    .map((option, index) => ({ label: option.label, count: counts[option.label] ?? 0, index }))
    .sort((first, second) => second.count - first.count || first.index - second.index);
  const shown = ranked.slice(0, MAX_SUMMARY_ITEMS);
  const summary = shown.map((entry) => `${entry.label} ×${entry.count}`).join(', ');
  return ranked.length > MAX_SUMMARY_ITEMS ? `${summary}, …` : summary;
}
