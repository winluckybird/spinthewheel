import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WHEEL_THEMES, contrastRatio } from '../../src/lib/wheel-engine';

const tokens = JSON.parse(
  readFileSync(new URL('../../design-system/spin-the-wheel/tokens.json', import.meta.url), 'utf8'),
) as {
  color: Record<'light' | 'dark', Record<string, { $value: string }>>;
};

describe('Wheel theme palette contract', () => {
  it('uses the decision palettes with a single label color per theme', () => {
    expect(WHEEL_THEMES.light).toEqual({
      backgrounds: ['#FFEDD5', '#DBEAFE', '#FEF3C7', '#DCFCE7'],
      labelColors: ['#0F172A'],
    });
    expect(WHEEL_THEMES.dark).toEqual({
      backgrounds: ['#7C2D12', '#1E3A8A', '#14532D', '#581C87'],
      labelColors: ['#F8FAFC'],
    });
  });

  it('computes WCAG contrast against known reference pairs', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
  });

  it('keeps every sector label at or above 4.5:1 in both themes', () => {
    for (const theme of ['light', 'dark'] as const) {
      const { backgrounds, labelColors } = WHEEL_THEMES[theme];
      expect(labelColors).toHaveLength(1);
      for (const background of backgrounds) {
        expect(contrastRatio(labelColors[0], background)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('meets the minimum contrast ratios from the palette decision', () => {
    const minLight = Math.min(
      ...WHEEL_THEMES.light.backgrounds.map((bg) => contrastRatio(WHEEL_THEMES.light.labelColors[0], bg)),
    );
    const minDark = Math.min(
      ...WHEEL_THEMES.dark.backgrounds.map((bg) => contrastRatio(WHEEL_THEMES.dark.labelColors[0], bg)),
    );
    expect(minLight).toBeCloseTo(14.63, 1);
    expect(minDark).toBeCloseTo(8.71, 1);
  });

  it('keeps the pointer token at or above 4.5:1 against every sector in both themes', () => {
    const pointerTokens = {
      light: tokens.color.light['on-primary'].$value,
      dark: tokens.color.dark['card-foreground'].$value,
    };
    for (const theme of ['light', 'dark'] as const) {
      for (const background of WHEEL_THEMES[theme].backgrounds) {
        expect(contrastRatio(pointerTokens[theme], background)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
