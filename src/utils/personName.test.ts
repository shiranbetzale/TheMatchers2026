import {applyNameToPayload, composeFullName} from './personName';
import detailsFormArray from './DetailsFormFields';
import {getVisibleFields, isFormComplete} from './formCompletion';
import {
  buildProfilePayload,
  getWizardValuesFromProfile,
} from '../components/Wizard/Wizard.helpers';

const nameFields = detailsFormArray.filter(field =>
  ['firstName', 'lastName'].includes(field.id),
);
const visibleIds = (values: Record<string, string>) =>
  getVisibleFields(nameFields, values).map(field => field.id);

describe('first and last name', () => {
  it('keeps multiple words and tidies spaces', () => {
    expect(composeFullName('  שרה   לאה ', ' בן  דוד ')).toBe('שרה לאה בן דוד');
  });

  it.each([
    ['שרה', ''],
    ['', 'כהן'],
    ['  ', 'כהן'],
  ])('needs both parts: "%s" "%s"', (firstName, lastName) => {
    expect(composeFullName(firstName, lastName)).toBe('');
    expect(isFormComplete(nameFields, {firstName, lastName})).toBe(false);
  });

  it('shows only the first and last name fields', () => {
    expect(visibleIds({fullName: 'שרה כהן'})).toEqual(['firstName', 'lastName']);
  });

  it('prefills the first name from a one-word name', () => {
    const values = getWizardValuesFromProfile({fullName: 'רחל'});

    expect(values.firstName).toBe('רחל');
    expect(values.lastName).toBeUndefined();
    expect(values.fullName).toBe('רחל');
  });

  it('does not split a name of several words', () => {
    const values = getWizardValuesFromProfile({fullName: 'שרה לאה כהן'});

    expect(values.firstName).toBe('');
    expect(values.lastName).toBeUndefined();
    expect(values.fullName).toBe('שרה לאה כהן');
  });

  it.each(['רחל', 'שרה לאה כהן'])(
    'does not require a last name for the untouched card "%s"',
    fullName => {
      const values = getWizardValuesFromProfile({fullName});

      expect(isFormComplete(nameFields, values)).toBe(true);
      expect(buildProfilePayload(values)).toMatchObject({fullName});
      expect(buildProfilePayload(values)).not.toHaveProperty('firstName');
      expect(buildProfilePayload(values)).not.toHaveProperty(
        'legacyNamePrefill',
      );
    },
  );

  it.each([
    ['רחל', {firstName: 'רבקה'}],
    ['רחל', {firstName: ''}],
    ['שרה לאה כהן', {firstName: 'שרה'}],
    ['שרה לאה כהן', {lastName: 'כהן'}],
  ])('requires both parts once the name of "%s" is edited', (fullName, edit) => {
    const values = {...getWizardValuesFromProfile({fullName}), ...edit};

    expect(isFormComplete(nameFields, values as Record<string, string>)).toBe(
      false,
    );
  });

  it('loads saved parts for editing and keeps them required', () => {
    const values = getWizardValuesFromProfile({
      fullName: 'שרה כהן',
      firstName: 'שרה',
      lastName: 'כהן',
    });

    expect(values.firstName).toBe('שרה');
    expect(isFormComplete(nameFields, {...values, lastName: ''})).toBe(false);
  });

  it('sends the composed full name with both parts', () => {
    expect(
      buildProfilePayload({
        fullName: 'ישן',
        firstName: ' שרה ',
        lastName: 'בן  דוד',
      }),
    ).toMatchObject({
      firstName: 'שרה',
      lastName: 'בן דוד',
      fullName: 'שרה בן דוד',
    });
  });

  it('keeps the saved full name while a part is missing', () => {
    const payload: Record<string, unknown> = {fullName: 'שרה כהן'};

    applyNameToPayload(payload, {firstName: 'שרה'});

    expect(payload).toEqual({fullName: 'שרה כהן'});
  });
});
