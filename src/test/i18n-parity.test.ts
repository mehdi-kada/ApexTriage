import { describe, it, expect } from 'vitest';
import { DICTIONARY } from '../lib/i18n';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null
      ? flattenKeys(value as Record<string, unknown>, `${prefix}${key}.`)
      : [`${prefix}${key}`]
  );
}

describe('English dictionary completeness', () => {
  const enKeys = flattenKeys(DICTIONARY.en as unknown as Record<string, unknown>);

  it('contains all required top-level UI sections', () => {
    expect(DICTIONARY.en.common).toBeDefined();
    expect(DICTIONARY.en.header).toBeDefined();
    expect(DICTIONARY.en.sidebar).toBeDefined();
    expect(DICTIONARY.en.canvas).toBeDefined();
    expect(DICTIONARY.en.inspector).toBeDefined();
    expect(DICTIONARY.en.ruleBuilder).toBeDefined();
  });

  it('has no empty translation values', () => {
    const empty = flattenKeys(DICTIONARY.en as unknown as Record<string, unknown>).filter((key) => {
      const value = key
        .split('.')
        .reduce<unknown>(
          (acc, part) => (acc as Record<string, unknown>)[part],
          DICTIONARY.en
        );
      return typeof value !== 'string' || value.trim() === '';
    });
    expect(empty).toEqual([]);
  });

  it('exposes comprehensive UI tokens in English', () => {
    expect(enKeys.length).toBeGreaterThan(50);
  });
});
