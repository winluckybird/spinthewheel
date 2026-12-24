import { describe, expect, it } from 'vitest';
import {
  createSectorPalette,
  formatWheelLabel,
  LARGE_TEXT_MIN_LABEL_FONT_SIZE,
  MIN_LABEL_FONT_SIZE,
  resolveWheelLabelFont,
  WHEEL_LABEL_FONT,
} from '../../src/lib/wheel-presentation';
import { contrastRatio, WHEEL_THEMES } from '../../src/lib/wheel-engine';

describe('Wheel sector palette generation', () => {
  it('produces one background per sector with no adjacent repeats including the wrap-around pair', () => {
    for (const theme of ['light', 'dark'] as const) {
      for (const count of [1, 2, 3, 4, 5, 8, 9, 17, 100, 1000]) {
        const { backgrounds } = createSectorPalette(theme, count);
        expect(backgrounds, `${theme} ${count}`).toHaveLength(count);
        if (count < 2) continue;
        for (let index = 0; index < count; index += 1) {
          const next = backgrounds[(index + 1) % count];
          expect(backgrounds[index], `${theme} ${count} adjacent pair at ${index}`).not.toBe(next);
        }
      }
    }
  });

  it('keeps sector label contrast at or above 4.5:1 in both themes', () => {
    for (const theme of ['light', 'dark'] as const) {
      for (const count of [1, 3, 5, 8, 9, 25, 1000]) {
        const { backgrounds, labelColor } = createSectorPalette(theme, count);
        expect(labelColor).toBe(WHEEL_THEMES[theme].labelColors[0]);
        for (const background of backgrounds) {
          expect(contrastRatio(labelColor, background), `${theme} ${background}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it('starts with the decision palette so existing light/dark sector identity is preserved', () => {
    for (const theme of ['light', 'dark'] as const) {
      const { backgrounds } = createSectorPalette(theme, WHEEL_THEMES[theme].backgrounds.length);
      expect(backgrounds).toEqual(WHEEL_THEMES[theme].backgrounds);
    }
  });

  it('handles empty and non-finite sector counts without throwing', () => {
    expect(createSectorPalette('light', 0).backgrounds).toEqual([]);
    expect(createSectorPalette('dark', Number.NaN).backgrounds).toEqual([]);
  });
});

describe('Wheel label adaptation', () => {
  const fit = { maxWidth: 154, minFontSize: MIN_LABEL_FONT_SIZE };

  it('keeps short labels intact', () => {
    expect(formatWheelLabel('Alice', fit)).toBe('Alice');
    expect(formatWheelLabel('  Classroom  A  ', fit)).toBe('Classroom A');
  });

  it('truncates a 100-character label with an ellipsis within the minimum-font width', () => {
    const longLabel = 'A'.repeat(100);
    const adapted = formatWheelLabel(longLabel, fit);
    expect(adapted.length).toBeLessThan(longLabel.length);
    expect(adapted.endsWith('…')).toBe(true);
    expect(formatWheelLabel(adapted, fit)).toBe(adapted);
  });

  it('protects a readable minimum font size while adapting long labels', () => {
    expect(MIN_LABEL_FONT_SIZE).toBeGreaterThanOrEqual(16);
    expect(LARGE_TEXT_MIN_LABEL_FONT_SIZE).toBeGreaterThan(MIN_LABEL_FONT_SIZE);
  });

  it('omits labels for extremely dense wheels so 1000 sectors do not collapse into overlapping text', () => {
    expect(formatWheelLabel('Alice', { ...fit, sectorAngleDeg: 360 / 1000 })).toBe('');
    expect(formatWheelLabel('Alice', { ...fit, sectorAngleDeg: 360 / 4 })).toBe('Alice');
  });

  it('never splits surrogate pairs when truncating unicode labels', () => {
    const adapted = formatWheelLabel('🎯'.repeat(60), fit);
    expect(adapted.endsWith('…')).toBe(true);
    for (const char of Array.from(adapted)) {
      expect(char.length).toBeLessThanOrEqual(2);
    }
  });
});

describe('Wheel label font resolution', () => {
  it('falls back to the self-hosted Inter stack matching --font-body', () => {
    expect(WHEEL_LABEL_FONT).toContain('Inter');
    expect(resolveWheelLabelFont(null)).toBe(WHEEL_LABEL_FONT);
  });
});
