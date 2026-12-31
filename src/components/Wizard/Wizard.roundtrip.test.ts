import detailsFormArray from '../../utils/DetailsFormFields';
import matchFormArray from '../../utils/MatchFormFields';
import {FormField} from '../../utils/FormFields.type';
import {
  buildProfilePayload,
  getWizardValuesFromProfile,
} from './Wizard.helpers';

const {
  PROFILE_WRITABLE_FIELDS,
} = require('../../../backend/routes/profiles/fields');

// The saved name line only shows what is stored.
const fields = [...detailsFormArray, ...matchFormArray].filter(
  field => field.id !== 'savedFullName',
);

// A card as the server returns it, with a value in every field of the form.
const storedValue = (field: FormField): unknown => {
  switch (field.fieldType) {
    case 'select':
    case 'radioButton':
      return field.options![field.options!.length - 1].label;
    case 'checkbox':
      return field.options!.slice(0, 2).map(option => String(option.id));
    case 'switch':
      return 'true';
    case 'range':
      return [field.minRange! + 1, field.maxRange! - 1];
    case 'datePicker':
      return '2000-05-17T00:00:00.000Z';
    default:
      return `${field.id} value`;
  }
};

const stored: Record<string, unknown> = {
  ...Object.fromEntries(fields.map(field => [field.id, storedValue(field)])),
  fullName: 'שרה לאה כהן',
  firstName: 'שרה לאה',
  lastName: 'כהן',
  gender: 'female',
  status: 'active',
  maritalStatus: 'divorcedWithChildrenStatus',
  hight: '1.66',
  phone: '0501234567',
  rabbiPhone: '0507654321',
  mail: 'sara@example.test',
  matchStatus: ['4', '5'],
  assignedMatchmaker: 'm1',
  images: [{uri: 'https://example.test/a.jpg'}],
  mainImageIndex: 0,
};

describe('loading and saving a saved card', () => {
  const values = getWizardValuesFromProfile(stored);
  const payload = buildProfilePayload(values);

  it.each(fields.map(field => [field.id]))('loads %s', id => {
    expect(String(values[id] ?? '')).not.toBe('');
  });

  it.each(fields.map(field => [field.id]))('saves %s unchanged', id => {
    // `status` holds the marital status in the form and in the payload.
    const expected = id === 'status' ? stored.maritalStatus : stored[id];

    expect(payload[id]).toEqual(expected);
  });

  it('keeps the values outside the form fields', () => {
    expect(payload).toMatchObject({
      assignedMatchmaker: 'm1',
      images: stored.images,
      mainImageIndex: '0',
    });
  });

  it('selects the saved option of every dropdown and radio field', () => {
    fields
      .filter(field => ['select', 'radioButton'].includes(field.fieldType))
      .forEach(field => {
        const option = field.options!.find(
          item => String(item.id) === values[`${field.id}OptionId`],
        );

        expect([field.id, option?.label]).toEqual([field.id, values[field.id]]);
      });
  });

  it('maps a multi-select saved by label to option ids', () => {
    const loaded = getWizardValuesFromProfile({
      matchHashkafa: ['religious', 'haredi', 'unknown'],
    });

    expect(loaded.matchHashkafa).toBe('["1","2","unknown"]');
  });

  it('does not send empty values for fields the card does not have', () => {
    const sparse = buildProfilePayload(
      getWizardValuesFromProfile({fullName: 'שרה', phone: '0501234567'}),
    );

    expect(sparse).not.toHaveProperty('city');
    expect(sparse).not.toHaveProperty('matchStatus');
    expect(sparse).not.toHaveProperty('matchCountOfChildren');
  });

  it('can store every form field on the server', () => {
    const rejected = fields
      .map(field => field.id)
      .filter(id => !PROFILE_WRITABLE_FIELDS.includes(id));

    expect(rejected).toEqual([]);
  });

  it('writes every option under its own field', () => {
    fields.forEach(field => {
      field.options?.forEach(option => {
        expect([field.id, option.name]).toEqual([field.id, field.id]);
      });
    });
  });
});
