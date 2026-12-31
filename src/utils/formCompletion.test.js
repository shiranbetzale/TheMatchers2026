import {
  isFieldVisible,
  isRequiredFormField,
  isRequiredFieldComplete,
  isSectionComplete,
  isFormComplete,
  validateWizardField,
  normalizeWizardFieldValue,
  hasVisibleFieldErrors,
} from './formCompletion';

const inputField = (id, extra = {}) => ({
  id,
  text: id,
  fieldType: 'input',
  ...extra,
});

describe('isFieldVisible / condition matching', () => {
  const fields = [
    inputField('maritalStatus'),
    inputField('countOfChildren', {
      condition: [{fieldId: 'maritalStatus', value: 'divorced'}],
    }),
    inputField('singleOnly', {
      condition: [{fieldId: 'maritalStatus', value: 'divorced', operator: 'neq'}],
    }),
  ];

  test('a field with no condition is always visible', () => {
    expect(isFieldVisible(fields[0], {}, fields)).toBe(true);
  });

  test('an eq condition hides the field until the value matches', () => {
    expect(isFieldVisible(fields[1], {maritalStatus: 'single'}, fields)).toBe(false);
    expect(isFieldVisible(fields[1], {maritalStatus: 'divorced'}, fields)).toBe(true);
  });

  test('a neq condition shows the field until the value matches', () => {
    expect(isFieldVisible(fields[2], {maritalStatus: 'single'}, fields)).toBe(true);
    expect(isFieldVisible(fields[2], {maritalStatus: 'divorced'}, fields)).toBe(false);
  });
});

describe('isRequiredFormField', () => {
  test('switch fields are never required', () => {
    expect(isRequiredFormField(inputField('a', {fieldType: 'switch'}))).toBe(false);
  });

  test('a range is required, unless the saved card never had it', () => {
    const range = inputField('b', {fieldType: 'range'});

    expect(isRequiredFormField(range)).toBe(true);
    expect(isRequiredFormField(range, {legacyEmptyFields: '["b"]'})).toBe(false);
  });

  test('a checkbox group is required', () => {
    expect(isRequiredFormField(inputField('c', {fieldType: 'checkbox'}))).toBe(true);
  });

  test('rabbiName and rabbiPhone are optional by id', () => {
    expect(isRequiredFormField(inputField('rabbiName'))).toBe(false);
    expect(isRequiredFormField(inputField('rabbiPhone'))).toBe(false);
  });

  test('a plain input field is required', () => {
    expect(isRequiredFormField(inputField('fullName'))).toBe(true);
  });
});

describe('isRequiredFieldComplete / isSectionComplete / isFormComplete', () => {
  const fields = [inputField('fullName'), inputField('phone')];

  test('a required field with no value is incomplete', () => {
    expect(isRequiredFieldComplete(fields[0], {})).toBe(false);
    expect(isRequiredFieldComplete(fields[0], {fullName: '  '})).toBe(false);
    expect(isRequiredFieldComplete(fields[0], {fullName: 'שם'})).toBe(true);
  });

  test('isSectionComplete requires every visible field filled', () => {
    expect(isSectionComplete(fields, {fullName: 'שם'})).toBe(false);
    expect(isSectionComplete(fields, {fullName: 'שם', phone: '0500000000'})).toBe(true);
  });

  test('isFormComplete ignores fields hidden by their condition', () => {
    const conditionalFields = [
      inputField('maritalStatus'),
      inputField('countOfChildren', {
        condition: [{fieldId: 'maritalStatus', value: 'divorced'}],
      }),
    ];

    expect(isFormComplete(conditionalFields, {maritalStatus: 'single'})).toBe(true);
    expect(isFormComplete(conditionalFields, {maritalStatus: 'divorced'})).toBe(false);
  });
});

describe('validateWizardField', () => {
  test('an empty value never produces an error', () => {
    expect(validateWizardField('phone', '')).toBe('');
    expect(validateWizardField('mail', '   ')).toBe('');
  });

  test('validates Israeli mobile phone numbers', () => {
    expect(validateWizardField('phone', '0501234567')).toBe('');
    expect(validateWizardField('phone', '972501234567')).toBe('');
    expect(validateWizardField('phone', '123')).toBe('invalidPhone');
  });

  test('validates email format', () => {
    expect(validateWizardField('mail', 'a@b.com')).toBe('');
    expect(validateWizardField('mail', 'not-an-email')).toBe('invalidEmail');
  });

  test('validates height in meters or centimeters format, within range', () => {
    expect(validateWizardField('hight', '1.75')).toBe('');
    expect(validateWizardField('hight', '175')).toBe('');
    expect(validateWizardField('hight', '75')).toBe('invalidHeight');
    expect(validateWizardField('hight', '3.50')).toBe('invalidHeight');
    expect(validateWizardField('hight', 'abc')).toBe('invalidHeight');
  });

  test('validates baal teshuva age against the profile age', () => {
    expect(validateWizardField('hozerBitshoveAge', '20', {age: '30'})).toBe('');
    expect(validateWizardField('hozerBitshoveAge', '40', {age: '30'})).toBe(
      'invalidBaalTeshuvaAge',
    );
    expect(validateWizardField('hozerBitshoveAge', 'abc', {age: '30'})).toBe(
      'invalidBaalTeshuvaAge',
    );
  });
});

describe('normalizeWizardFieldValue', () => {
  test('strips non-digit characters from phone fields', () => {
    expect(normalizeWizardFieldValue('phone', '050-123 4567')).toBe('0501234567');
  });

  test('lowercases email fields', () => {
    expect(normalizeWizardFieldValue('mail', 'Test@Example.com')).toBe(
      'test@example.com',
    );
  });

  test('converts a 3-digit height into meters format', () => {
    expect(normalizeWizardFieldValue('hight', '175')).toBe('1.75');
  });

  test('leaves an already-formatted height untouched', () => {
    expect(normalizeWizardFieldValue('hight', '1.75')).toBe('1.75');
  });

  test('leaves unrelated fields untouched', () => {
    expect(normalizeWizardFieldValue('fullName', '  שם  ')).toBe('  שם  ');
  });
});

describe('hasVisibleFieldErrors', () => {
  const fields = [
    inputField('maritalStatus'),
    inputField('countOfChildren', {
      condition: [{fieldId: 'maritalStatus', value: 'divorced'}],
    }),
  ];

  test('ignores errors on fields that are currently hidden', () => {
    const errors = {countOfChildren: 'invalidValue'};
    expect(hasVisibleFieldErrors(fields, {maritalStatus: 'single'}, errors)).toBe(false);
    expect(hasVisibleFieldErrors(fields, {maritalStatus: 'divorced'}, errors)).toBe(true);
  });
});
