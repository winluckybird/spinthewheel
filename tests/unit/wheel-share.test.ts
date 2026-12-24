import { describe, expect, it } from 'vitest';
import {
  DEFAULT_WHEEL_PREFERENCES,
  parseWheelConfig,
  toLegacyWheelConfig,
  type WheelConfig,
  type WheelConfigV1,
} from '../../src/lib/wheel-storage';
import {
  COMPACT_SHARE_MAGIC,
  compressShareBytes,
  createShareLink,
  decodeConfigFromHash,
  decompressShareBytes,
  encodeConfigToHash,
  exportConfigToJson,
  MAX_HASH_LENGTH,
  SHARE_LINK_TOO_LONG,
  TOO_LONG_LINK,
  validateShareHash,
} from '../../src/lib/wheel-share';

const v2Config: WheelConfig = {
  version: 2,
  options: [{ label: 'Alice', weight: 3 }, { label: 'Bob' }],
  theme: 'dark',
  muted: true,
  spinBehavior: { duration: 3000, revolutions: 4, easing: 'dramatic', direction: -1 },
  noRepeat: true,
  largeText: true,
};

function configWithOptions(count: number, prefix = 'Student'): WheelConfigV1 {
  return {
    version: 1,
    options: Array.from({ length: count }, (_, index) => ({
      label: `${prefix} ${index + 1}`,
      ...(index % 7 === 0 ? { weight: (index % 5) + 1 } : {}),
    })),
    theme: 'light',
    muted: false,
  };
}

describe('Pure share compression primitives', () => {
  it('round-trips arbitrary bytes through LZW compression', () => {
    const samples = [
      new Uint8Array([]),
      new Uint8Array([65]),
      new TextEncoder().encode('Alice|3\nBob\nAlice|3\nBob\n'.repeat(40)),
      Uint8Array.from({ length: 512 }, (_, index) => (index * 37 + 11) % 256),
    ];

    for (const bytes of samples) {
      expect(decompressShareBytes(compressShareBytes(bytes), 100_000)).toEqual(bytes);
    }
  });

  it('compresses repetitive option payloads smaller than the raw bytes', () => {
    const raw = new TextEncoder().encode(configWithOptions(120).options.map((option) => option.label).join('\n'));
    const compressed = compressShareBytes(raw);
    expect(compressed.length).toBeLessThan(raw.length);
  });

  it('rejects corrupted or truncated compressed streams strictly', () => {
    const compressed = compressShareBytes(new TextEncoder().encode('Alice\nBob\nAlice\nBob\n'.repeat(30)));
    const truncated = compressed.slice(0, Math.floor(compressed.length / 2));
    expect(() => decompressShareBytes(truncated, 100_000)).toThrow();

    const corrupted = compressed.slice();
    corrupted[corrupted.length - 1] ^= 0xff;
    expect(() => decompressShareBytes(corrupted, 100_000)).toThrow();

    expect(() => decompressShareBytes(compressed, 10)).toThrow();
  });
});

describe('Compact share encoding with legacy compatibility', () => {
  it('decodes legacy base64url JSON share links and keeps JSON export byte-identical', () => {
    const json = JSON.stringify(toLegacyWheelConfig(v2Config));
    const legacyHash = `#wheel=${Buffer.from(json, 'utf8').toString('base64url')}`;

    expect(decodeConfigFromHash(legacyHash).value).toEqual(parseWheelConfig(toLegacyWheelConfig(v2Config)).value);
    expect(exportConfigToJson(v2Config)).toBe(JSON.stringify(toLegacyWheelConfig(v2Config), null, 2));
  });

  it('round-trips Unicode, weights, escaping and preferences in a compact link', () => {
    const config: WheelConfigV1 = {
      version: 1,
      options: [
        { label: 'Åland|2', weight: 2.5 },
        { label: '😀 Emoji \\ pipe' },
        { label: 'A < B' },
      ],
      theme: 'dark',
      muted: true,
    };
    const hash = encodeConfigToHash(config);

    expect(hash.startsWith('#wheel=')).toBe(true);
    expect(hash.length).toBeLessThan(MAX_HASH_LENGTH);
    expect(decodeConfigFromHash(hash)).toEqual({
      value: { ...v2Config, options: config.options, ...DEFAULT_WHEEL_PREFERENCES },
      migrated: true,
    });
  });

  it('fits a long option list in a share link under the length cap', () => {
    const config = configWithOptions(220);
    const hash = encodeConfigToHash(config);

    expect(hash.length).toBeLessThanOrEqual(MAX_HASH_LENGTH);
    expect(decodeConfigFromHash(hash)).toEqual({
      migrated: true,
      value: {
        version: 2,
        options: config.options,
        theme: 'light',
        muted: false,
        ...DEFAULT_WHEEL_PREFERENCES,
      },
    });
  });

  it('chooses the compact representation when it is shorter than legacy JSON', () => {
    const config = configWithOptions(60);
    const hash = encodeConfigToHash(config);
    const payload = Buffer.from(hash.slice('#wheel='.length), 'base64url');

    expect(payload[0]).toBe(COMPACT_SHARE_MAGIC);
    expect(hash.length).toBeLessThan(
      `#wheel=${Buffer.from(JSON.stringify(config), 'utf8').toString('base64url')}`.length,
    );
  });

  it('rejects tampered compact links with a readable warning', () => {
    const hash = encodeConfigToHash(configWithOptions(20));
    const payload = Buffer.from(hash.slice('#wheel='.length), 'base64url');
    const tampered = Buffer.from(payload);
    tampered[1] = 0x7f;

    expect(decodeConfigFromHash(`#wheel=${tampered.toString('base64url')}`)).toEqual({
      value: null,
      warning: 'Shared link was unreadable.',
    });
  });
});

describe('Encode-side share link length validation', () => {
  it('returns a valid link when the encoded hash fits the cap', () => {
    const result = createShareLink('https://example.test/en/', configWithOptions(50));
    expect(result.warning).toBeUndefined();
    expect(result.link).toContain('#wheel=');
    expect(validateShareHash(result.link!.slice(result.link!.indexOf('#')))).toEqual({ ok: true });
    expect(decodeConfigFromHash(result.link!.slice(result.link!.indexOf('#'))).value?.options).toHaveLength(50);
  });

  it('refuses to emit an undecodable link and explains the export fallback', () => {
    const huge = configWithOptions(1000, 'A very long classroom participant name for each student');
    const result = createShareLink('https://example.test/en/', huge);

    expect(result.link).toBeNull();
    expect(result.warning).toBe(SHARE_LINK_TOO_LONG);
    expect(result.warning).toMatch(/export json|download/i);
  });

  it('flags over-length hashes before decoding', () => {
    expect(validateShareHash(`#wheel=${'A'.repeat(MAX_HASH_LENGTH)}`)).toEqual({ ok: false, warning: TOO_LONG_LINK });
    expect(validateShareHash('#wheel=!!!')).toEqual({ ok: false, warning: 'Shared link was unreadable.' });
  });
});
