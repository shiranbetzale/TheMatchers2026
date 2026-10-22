import {formatProfileOptionValue} from './shareFormatting';
import he from '../translations/he.json';

describe('formatProfileOptionValue', () => {
  test('resolves a known option id to its label translation', () => {
    expect(formatProfileOptionValue('status', '1')).toBe(he.singleStatus);
  });

  test('prefers the gender-specific label when a gender is provided', () => {
    expect(formatProfileOptionValue('status', '1', 'male')).toBe(he.singleStatusMale);
    expect(formatProfileOptionValue('status', '1', 'female')).toBe(he.singleStatusFemale);
  });

  test('matches an option by its label string, not just its numeric id', () => {
    expect(formatProfileOptionValue('status', 'divorcedStatus')).toBe(
      he.divorcedStatus,
    );
  });

  test('formats a JSON array of values by joining translated labels', () => {
    const result = formatProfileOptionValue('status', JSON.stringify(['1', '3']));
    expect(result).toBe(`${he.singleStatus}, ${he.divorcedStatus}`);
  });

  test('falls back to translating the raw value when the field has no options', () => {
    expect(formatProfileOptionValue('unknownField', 'someValue')).toBe('someValue');
  });

  test('falls back to translating an unmatched option value', () => {
    expect(formatProfileOptionValue('status', 'not-a-real-option')).toBe(
      'not-a-real-option',
    );
  });
});
