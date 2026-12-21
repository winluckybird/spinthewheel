import { describe, expect, it } from 'vitest';
import { canTrack, gaDisableFlag, safeEventParams } from '../../src/lib/analytics';

describe('analytics privacy helpers', () => {
  it('only permits tracking with both an id and accepted consent', () => {
    expect(canTrack('G-TEST123456', 'accepted')).toBe(true);
    expect(canTrack('G-TEST123456', 'declined')).toBe(false);
    expect(canTrack('', 'accepted')).toBe(false);
    expect(canTrack('G-TEST123456', null)).toBe(false);
  });

  it('names the opt-out flag after the measurement id', () => {
    expect(gaDisableFlag('G-TEST123456')).toBe('ga-disable-G-TEST123456');
  });

  it('keeps only whitelisted scalar event parameters', () => {
    expect(
      safeEventParams({
        wheel_id: 'name-wheel',
        enabled: true,
        count: 2,
        label: 'Alice',
        config: '{}',
        share_link: 'https://example.test/#wheel=secret',
      }),
    ).toEqual({ wheel_id: 'name-wheel', enabled: true, count: 2 });
  });
});
