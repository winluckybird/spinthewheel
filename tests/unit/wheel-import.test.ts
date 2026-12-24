import { describe, expect, it } from 'vitest';
import {
  MAX_IMPORT_LINES,
  parseImportedOptions,
  setOptionWeight,
} from '../../src/lib/wheel-import';
import { optionsToText, parseOptionsText } from '../../src/lib/wheel-storage';

describe('CSV and multi-line import parsing', () => {
  it('trims labels, skips blank lines and reads label|weight format', () => {
    const result = parseImportedOptions('  Alice | 3 \n\nBob\n  Charlie|1.5  ');

    expect(result.options).toEqual([
      { label: 'Alice', weight: 3 },
      { label: 'Bob' },
      { label: 'Charlie', weight: 1.5 },
    ]);
    expect(result.warnings).toEqual([]);
  });

  it('imports CSV rows with an optional header and weight column', () => {
    const result = parseImportedOptions('label,weight\nAlice,2\n"Smith, Bob",1.5\nCharlie');

    expect(result.options).toEqual([
      { label: 'Alice', weight: 2 },
      { label: 'Smith, Bob', weight: 1.5 },
      { label: 'Charlie' },
    ]);
    expect(result.warnings).toEqual([]);
  });

  it('expands a flat CSV row of names into separate options', () => {
    const result = parseImportedOptions('Alice,Bob,Charlie');

    expect(result.options).toEqual([{ label: 'Alice' }, { label: 'Bob' }, { label: 'Charlie' }]);
  });

  it('deduplicates trimmed labels case-insensitively and reports which were skipped', () => {
    const result = parseImportedOptions('Alice\n  alice  \nBob\nALICE\nBob');

    expect(result.options).toEqual([{ label: 'Alice' }, { label: 'Bob' }]);
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toContain('duplicate');
    expect(result.warnings[0]).toContain('alice');
  });

  it('reports invalid weights and overlong labels with readable line numbers', () => {
    const result = parseImportedOptions('Alice|0\nBob|-2\n' + 'x'.repeat(101) + '\nCharlie');

    expect(result.options).toEqual([{ label: 'Charlie' }]);
    expect(result.warnings).toHaveLength(3);
    expect(result.warnings[0]).toMatch(/line 1/i);
    expect(result.warnings[0]).toMatch(/positive number/i);
    expect(result.warnings[1]).toMatch(/line 2/i);
    expect(result.warnings[2]).toMatch(/line 3/i);
    expect(result.warnings[2]).toMatch(/100/i);
  });

  it('caps imported lines and warns when remaining lines are skipped', () => {
    const text = Array.from({ length: MAX_IMPORT_LINES + 5 }, (_, index) => `Item ${index + 1}`).join('\n');
    const result = parseImportedOptions(text);

    expect(result.options).toHaveLength(MAX_IMPORT_LINES);
    expect(result.options[0]).toEqual({ label: 'Item 1' });
    expect(result.options[MAX_IMPORT_LINES - 1]).toEqual({ label: `Item ${MAX_IMPORT_LINES}` });
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toMatch(/1000/);
    expect(result.warnings[0]).toMatch(/5/);
  });

  it('warns when no valid entries can be imported', () => {
    const result = parseImportedOptions('\n  \n');

    expect(result.options).toEqual([]);
    expect(result.warnings[0]).toMatch(/no valid entries/i);
  });

  it('round-trips imported options through the label|weight text format', () => {
    const imported = parseImportedOptions('Alice|2\n"Smith, Bob",1.5\nCharlie').options;
    const text = optionsToText(imported);

    expect(text.split('\n')).toEqual(['Alice|2', 'Smith, Bob|1.5', 'Charlie']);
    expect(parseOptionsText(text)).toEqual(imported);
  });
});

describe('per-item weight editing', () => {
  it('updates one weight without mutating the original options', () => {
    const options = [{ label: 'Alice' }, { label: 'Bob', weight: 2 }];
    const next = setOptionWeight(options, 0, 4);

    expect(next).toEqual([{ label: 'Alice', weight: 4 }, { label: 'Bob', weight: 2 }]);
    expect(options).toEqual([{ label: 'Alice' }, { label: 'Bob', weight: 2 }]);
  });

  it('ignores invalid weights and out-of-range indices', () => {
    const options = [{ label: 'Alice' }];
    expect(setOptionWeight(options, 0, 0)).toEqual(options);
    expect(setOptionWeight(options, 0, Number.NaN)).toEqual(options);
    expect(setOptionWeight(options, 2, 3)).toEqual(options);
  });
});
