import {FormField} from '../FormFields.type';
import {findFieldOptionByValue} from './optionMatching';

export const isSingleConditionMatched = (
  condition: NonNullable<FormField['condition']>[number],
  values: Record<string, string>,
  fields: FormField[],
) => {
  const currentValue = getSelectedConditionValue(
    condition.fieldId,
    values,
    fields,
  );
  const currentValues = Array.isArray(currentValue)
    ? currentValue
    : [currentValue];
  const isMatched = currentValues.map(String).includes(condition.value);

  if (condition.operator === 'neq') {
    return !isMatched;
  }

  return isMatched;
};

const parseMultiValue = (value: unknown) => {
  if (Array.isArray(value)) {
    return value.map(item => String(item));
  }

  if (value === undefined || value === null || value === '') {
    return null;
  }

  const rawValue = String(value);

  try {
    const parsed = JSON.parse(rawValue);

    if (Array.isArray(parsed)) {
      return parsed.map(item => String(item));
    }
  } catch {
    return null;
  }

  return null;
};

export const getSelectedConditionValue = (
  fieldId: string,
  values: Record<string, string>,
  fields: FormField[],
) => {
  const storedOptionId = values[`${fieldId}OptionId`];
  const field = fields.find(item => item.id === fieldId);

  if (storedOptionId) {
    const selectedOption = findFieldOptionByValue(field, storedOptionId);

    if (
      selectedOption &&
      !isConditionListMatched(
        selectedOption.isShow,
        values,
        fields,
        selectedOption.isShowMatch,
      )
    ) {
      return '';
    }

    if (
      selectedOption?.hideWhen?.length &&
      selectedOption.hideWhen.every(condition =>
        isSingleConditionMatched(condition, values, fields),
      )
    ) {
      return '';
    }

    return storedOptionId;
  }

  const value = values[fieldId];

  const multiValue = parseMultiValue(value);

  if (multiValue) {
    return multiValue.flatMap(item => {
      const option = findFieldOptionByValue(field, item);

      // A selection whose option is hidden from the user does not count.
      if (
        option?.hideWhen?.length &&
        option.hideWhen.every(condition =>
          isSingleConditionMatched(condition, values, fields),
        )
      ) {
        return [];
      }

      return option ? [String(option.id), option.label, option.name] : [item];
    });
  }

  const option = findFieldOptionByValue(field, value);

  return option ? String(option.id) : value;
};

export const isConditionListMatched = (
  conditions: FormField['condition'],
  values: Record<string, string>,
  fields: FormField[],
  match: 'any' | 'all' = 'any',
) => {
  if (!conditions?.length) {
    return true;
  }

  const matcher = (condition: NonNullable<FormField['condition']>[number]) =>
    isSingleConditionMatched(condition, values, fields);

  return match === 'all' ? conditions.every(matcher) : conditions.some(matcher);
};

export const isFieldVisible = (
  field: FormField,
  values: Record<string, string>,
  fields: FormField[],
): boolean => {
  if (!field.condition?.length) {
    return true;
  }

  // A condition on a hidden field does not count: its answer is left over from
  // an earlier choice, e.g. custody details after the status became widowed.
  return field.condition.some(condition => {
    const parent = fields.find(item => item.id === condition.fieldId);

    return (
      (!parent || isFieldVisible(parent, values, fields)) &&
      isSingleConditionMatched(condition, values, fields)
    );
  });
};
