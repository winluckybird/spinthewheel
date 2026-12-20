import { describe, expect, it } from 'vitest';
import { getCopy } from '../../src/lib/copy';

describe('English copy structure', () => {
  it('returns the home title for the English locale', () => {
    expect(getCopy('en', 'home.title')).toBe('Spin the Wheel');
  });
});
