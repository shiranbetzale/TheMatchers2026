import {FormField} from '../FormFields.type';
import translations from '../../translations';

const normalizeOptionValue = (value: unknown) =>
  String(value || '')
    .trim()
    .toLowerCase();

export const findFieldOptionByValue = (
  field: FormField | undefined,
  value: unknown,
) => {
  const normalizedValue = normalizeOptionValue(value);

  if (!normalizedValue) {
    return undefined;
  }

  return field?.options?.find(option => {
    const translationKeys = [
      option.label,
      ...Object.values(option.genderLabels || {}),
    ];
    const translatedValues = Object.values(translations).flatMap(language =>
      translationKeys.map(key => language[key]),
    );
    const possibleValues = [
      option.id,
      option.label,
      option.name,
      ...Object.values(option.genderLabels || {}),
      ...translatedValues,
    ];

    return possibleValues.some(
      possibleValue => normalizeOptionValue(possibleValue) === normalizedValue,
    );
  });
};
