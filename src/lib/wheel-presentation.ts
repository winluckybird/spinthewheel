import type { WheelOption, WheelTheme } from './wheel-engine';

export const WHEEL_LABEL_FONT = 'Inter, system-ui, sans-serif';
export const WHEEL_BASE_CANVAS_SIZE = 500;
export const MIN_LABEL_FONT_SIZE = 20;
export const LARGE_TEXT_MIN_LABEL_FONT_SIZE = 26;
export const MIN_LABEL_SECTOR_ANGLE = 4;

export const SECTOR_LABEL_COLORS: Record<WheelTheme, string> = {
  light: '#0F172A',
  dark: '#F8FAFC',
};

export const SECTOR_COLOR_POOLS: Record<WheelTheme, readonly string[]> = {
  light: ['#FFEDD5', '#DBEAFE', '#FEF3C7', '#DCFCE7', '#FCE7F3', '#E0E7FF', '#CCFBF1', '#F3E8FF'],
  dark: ['#7C2D12', '#1E3A8A', '#14532D', '#581C87', '#831843', '#164E63', '#78350F', '#312E81'],
};

const POOL_STRIDE = 1;
const ELLIPSIS = '…';
const WIDTH_SAFETY_FACTOR = 1.1;
const NARROW_CHARS = new Set(Array.from("iljtf|.,:;'!()[]"));
const WIDE_CHARS = new Set(Array.from('WM@%'));

export interface WheelPalette {
  backgrounds: string[];
  labelColor: string;
}

export interface LabelFit {
  maxWidth: number;
  minFontSize: number;
  sectorAngleDeg?: number;
}

export function createSectorPalette(theme: WheelTheme, sectorCount: number): WheelPalette {
  const pool = SECTOR_COLOR_POOLS[theme];
  const count = Number.isFinite(sectorCount) ? Math.max(0, Math.floor(sectorCount)) : 0;
  const backgrounds: string[] = [];

  for (let index = 0; index < count; index += 1) {
    const preferred = (index * POOL_STRIDE) % pool.length;
    let chosen = pool[preferred];
    for (let offset = 0; offset < pool.length; offset += 1) {
      const candidate = pool[(preferred + offset) % pool.length];
      if (candidate === backgrounds[index - 1]) continue;
      if (index === count - 1 && count > 1 && candidate === backgrounds[0]) continue;
      chosen = candidate;
      break;
    }
    backgrounds.push(chosen);
  }

  return { backgrounds, labelColor: SECTOR_LABEL_COLORS[theme] };
}

export function estimateLabelWidth(text: string, fontSize: number): number {
  let ems = 0;
  for (const char of Array.from(text)) {
    if (NARROW_CHARS.has(char)) ems += 0.32;
    else if (WIDE_CHARS.has(char)) ems += 0.9;
    else if (char === ' ') ems += 0.3;
    else if ((char.codePointAt(0) ?? 0) > 0x2e80) ems += 1;
    else if (char >= 'A' && char <= 'Z') ems += 0.68;
    else if (char >= '0' && char <= '9') ems += 0.6;
    else ems += 0.56;
  }
  return ems * fontSize * WIDTH_SAFETY_FACTOR;
}

export function formatWheelLabel(label: string, fit: LabelFit): string {
  const normalized = label.replace(/\s+/g, ' ').trim();
  if (!normalized || (fit.sectorAngleDeg ?? 360) < MIN_LABEL_SECTOR_ANGLE) return '';

  const maxWidth = Math.max(0, fit.maxWidth);
  const minFontSize = Math.max(1, fit.minFontSize);
  if (estimateLabelWidth(normalized, minFontSize) <= maxWidth) return normalized;

  const chars = Array.from(normalized);
  let low = 0;
  let high = chars.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (estimateLabelWidth(chars.slice(0, mid).join('') + ELLIPSIS, minFontSize) <= maxWidth) low = mid;
    else high = mid - 1;
  }
  return (low > 0 ? chars.slice(0, low).join('') : '') + ELLIPSIS;
}

export function resolveWheelLabelFont(element: Element | null): string {
  if (!element || typeof getComputedStyle !== 'function') return WHEEL_LABEL_FONT;
  const token = getComputedStyle(element).getPropertyValue('--font-body').trim();
  return token || WHEEL_LABEL_FONT;
}

export function formatWheelA11ySummary(
  options: readonly WheelOption[],
  currentIndex: number | null,
): string {
  const list = options.length > 0
    ? options.map((option, index) => `${index + 1}. ${option.label}`).join(', ')
    : 'none';
  const validIndex = currentIndex !== null && Number.isInteger(currentIndex) && currentIndex >= 0 && currentIndex < options.length
    ? currentIndex
    : null;
  const current = validIndex !== null
    ? `${validIndex + 1} of ${options.length} (${options[validIndex].label})`
    : 'none';
  return `Wheel options: ${list}. Current index: ${current}. Press Ctrl+Enter to spin.`;
}
