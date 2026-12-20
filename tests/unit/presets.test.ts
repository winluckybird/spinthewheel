import { describe, expect, it } from 'vitest';
import { toolPresets } from '../../src/lib/presets';

describe('tool preset copy', () => {
  it('has non-empty copy for every configured tool page', () => {
    expect(toolPresets.length).toBe(9);

    for (const preset of toolPresets) {
      for (const field of ['h1', 'title', 'description', 'intro', 'useCases'] as const) {
        expect(preset[field], `${preset.id}.${field}`).toBeTypeOf('string');
        expect(preset[field].trim().length, `${preset.id}.${field}`).toBeGreaterThan(0);
      }
    }
  });
});
