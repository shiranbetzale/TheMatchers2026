import {applyNameToPayload, composeFullName} from './personName';
import detailsFormArray from './DetailsFormFields';
import {getVisibleFields, isFormComplete} from './formCompletion';
import {
  buildProfilePayload,
  getWizardValuesFromProfile,
} from '../components/Wizard/Wizard.helpers';

const nameFields = detailsFormArray.filter(field =>
  ['fullName', 'firstName', 'lastName'].includes(field.id),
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

  it('never splits a saved full name, and shows it until the parts spell it', () => {
    const values = getWizardValuesFromProfile({fullName: 'שרה לאה כהן'});

    expect(values.firstName).toBeUndefined();
    expect(values.lastName).toBeUndefined();
    expect(visibleIds(values)).toEqual(['fullName', 'firstName', 'lastName']);
    expect(
      visibleIds({...values, firstName: 'שרה לאה', lastName: 'כהן'}),
    ).toEqual(['firstName', 'lastName']);
  });

  it('shows no saved-name field for a new candidate', () => {
    expect(visibleIds({})).toEqual(['firstName', 'lastName']);
  });

  it('loads saved parts for editing', () => {
    const values = getWizardValuesFromProfile({
      fullName: 'שרה כהן',
      firstName: 'שרה',
      lastName: 'כהן',
    });

    expect(visibleIds(values)).toEqual(['firstName', 'lastName']);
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
