export type WheelTheme = 'light' | 'dark';

export const SECTOR_LABEL_COLORS: Record<WheelTheme, string> = {
  light: '#0F172A',
  dark: '#F8FAFC',
};

export const SECTOR_COLOR_POOLS: Record<WheelTheme, readonly string[]> = {
  light: ['#FFEDD5', '#DBEAFE', '#FEF3C7', '#DCFCE7', '#FCE7F3', '#E0E7FF', '#CCFBF1', '#F3E8FF'],
  dark: ['#7C2D12', '#1E3A8A', '#14532D', '#581C87', '#831843', '#164E63', '#78350F', '#312E81'],
};

export const WHEEL_THEMES: Record<WheelTheme, { backgrounds: string[]; labelColors: string[] }> = {
  light: {
    backgrounds: SECTOR_COLOR_POOLS.light.slice(0, 4),
    labelColors: [SECTOR_LABEL_COLORS.light],
  },
  dark: {
    backgrounds: SECTOR_COLOR_POOLS.dark.slice(0, 4),
    labelColors: [SECTOR_LABEL_COLORS.dark],
  },
};

export const MAX_OPTION_LINES = 1000;
export const MAX_LABEL_LENGTH = 100;
export const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

export function escapeLabel(label: string): string {
  return label.replace(/\\/g, '\\\\').replace(/\|/g, '\\|');
}

export function unescapeLabel(label: string): string {
  return label.replace(/\\([\\|])/g, '$1');
}

export function lastUnescapedPipe(line: string): number {
  for (let index = line.length - 1; index >= 0; index -= 1) {
    if (line[index] === '|' && line[index - 1] !== '\\') return index;
  }
  return -1;
}

export function parsePositiveWeight(value: string): number | null {
  const weight = Number(value);
  return Number.isFinite(weight) && weight > 0 ? weight : null;
}
