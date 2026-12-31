import {FormField} from '../FormFields.type';
import {parseArrayValue} from '../GenerateField/parseValue';
import {OPTIONAL_FIELD_IDS} from './fieldIdSets';
import {findFieldOptionByValue} from './optionMatching';
import {getVisibleFields, getVisibleOptions} from './visibility';

const isFilled = (value: unknown) =>
  value !== undefined && value !== null && String(value).trim().length > 0;

// Set when a saved card is opened: the required fields it has no value for.
// Editing such a card does not require them.
export const LEGACY_EMPTY_KEY = 'legacyEmptyFields';

const isLegacyEmpty = (fieldId: string, values: Record<string, string>) =>
  parseArrayValue(values[LEGACY_EMPTY_KEY]).includes(fieldId);

export const isRequiredFormField = (
  field: FormField,
  values: Record<string, string> = {},
) =>
  !field.isOptional?.(values) &&
  !OPTIONAL_FIELD_IDS.has(field.id) &&
  !isLegacyEmpty(field.id, values) &&
  field.fieldType !== 'switch';

// A checkbox group needs at least one selected option among those shown.
const hasSelectedOption = (
  field: FormField,
  values: Record<string, string>,
  allFields: FormField[],
) => {
  const options = getVisibleOptions(field, values, allFields);

  if (!options?.length) {
    return true;
  }

  return parseArrayValue(values[field.id]).some(item =>
    findFieldOptionByValue({...field, options}, item),
  );
};

export const isRequiredFieldComplete = (
  field: FormField,
  values: Record<string, string>,
  allFields: FormField[] = [field],
) => {
  if (!isRequiredFormField(field, values)) {
    return true;
  }

  return field.fieldType === 'checkbox'
    ? hasSelectedOption(field, values, allFields)
    : isFilled(values[field.id]);
};

export const isSectionComplete = (
  fields: FormField[],
  values: Record<string, string>,
  allFields = fields,
) =>
  getVisibleFields(fields, values, allFields).every(field =>
    isRequiredFieldComplete(field, values, allFields),
  );

export const isFormComplete = (
  fields: FormField[],
  values: Record<string, string>,
) =>
  getVisibleFields(fields, values, fields).every(field =>
    isRequiredFieldComplete(field, values, fields),
  );

export const hasVisibleFieldErrors = (
  fields: FormField[],
  values: Record<string, string>,
  errors: Record<string, string>,
) =>
  getVisibleFields(fields, values, fields).some(field =>
    Boolean(errors[field.id]),
  );

// Who the candidate is, and what the form itself depends on. A card without one
// of these is still asked for it.
const ALWAYS_REQUIRED_IDS = new Set([
  'firstName',
  'lastName',
  'phone',
  'gender',
]);

// The required fields a saved card has no value for. A field that is shown only
// under a condition counts only when it was shown, so choosing that condition in
// this edit still asks for it. A checkbox group counts either way.
export const getLegacyEmptyFields = (
  fields: FormField[],
  values: Record<string, string>,
) =>
  fields
    .filter(field => !ALWAYS_REQUIRED_IDS.has(field.id))
    .filter(
      field =>
        field.fieldType === 'checkbox' ||
        getVisibleFields([field], values, fields).length > 0,
    )
    .filter(field => !isRequiredFieldComplete(field, values, fields))
    .map(field => field.id);
