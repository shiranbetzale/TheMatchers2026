import {FormField} from '../FormFields.type';
import {OPTIONAL_FIELD_IDS} from './fieldIdSets';
import {getVisibleFields} from './visibility';

const isFilled = (value: unknown) =>
  value !== undefined && value !== null && String(value).trim().length > 0;

export const isRequiredFormField = (
  field: FormField,
  values: Record<string, string> = {},
) =>
  !field.isOptional?.(values) &&
  !OPTIONAL_FIELD_IDS.has(field.id) &&
  field.fieldType !== 'switch' &&
  field.fieldType !== 'range' &&
  field.fieldType !== 'checkbox';

export const isRequiredFieldComplete = (
  field: FormField,
  values: Record<string, string>,
) => {
  if (!isRequiredFormField(field, values)) {
    return true;
  }

  return isFilled(values[field.id]);
};

export const isSectionComplete = (
  fields: FormField[],
  values: Record<string, string>,
  allFields = fields,
) =>
  getVisibleFields(fields, values, allFields).every(field =>
    isRequiredFieldComplete(field, values),
  );

export const isFormComplete = (
  fields: FormField[],
  values: Record<string, string>,
) =>
  getVisibleFields(fields, values, fields).every(field =>
    isRequiredFieldComplete(field, values),
  );

export const hasVisibleFieldErrors = (
  fields: FormField[],
  values: Record<string, string>,
  errors: Record<string, string>,
) =>
  getVisibleFields(fields, values, fields).some(field =>
    Boolean(errors[field.id]),
  );
