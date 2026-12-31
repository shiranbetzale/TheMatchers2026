import matchFormArray from '.';
import {
  findFieldOptionByValue,
  getVisibleFields,
  getVisibleOptions,
} from '../formCompletion';
import {parseArrayValue} from '../GenerateField/parseValue';
import {getMaritalStatusId} from '../maritalStatus';

type Values = Record<string, unknown>;

const genderId = (values: Values) => {
  const id = String(values.genderOptionId || '').trim();
  const gender = String(values.gender || '')
    .trim()
    .toLowerCase();

  if (id === '1' || ['1', 'male', 'זכר'].includes(gender)) {
    return '1';
  }

  return id === '2' || ['2', 'female', 'נקבה'].includes(gender) ? '2' : '';
};

// A divorced woman is not asked whether she is open to a Cohen.
export const isCohenPreferenceHidden = (values: Values) =>
  genderId(values) === '2' &&
  ['3', '5'].includes(
    String(values.statusOptionId || '') || getMaritalStatusId(values),
  );

// The partner preferences as the form shows them. A preference the candidate is
// not shown, or a selection of a hidden option, is left out.
export const withApplicablePreferences = <T extends Values>(source: T): T => {
  const gender = genderId(source);

  // Without a gender it is unknown what the form would show.
  if (!gender) {
    return source;
  }

  const context: Record<string, string> = {
    genderOptionId: gender,
    isCohen: String(source.isCohen ?? ''),
    matchStatus: JSON.stringify(parseArrayValue(source.matchStatus)),
    matchZerem: String(source.matchZerem ?? ''),
  };
  const visible = new Set(
    getVisibleFields(matchFormArray, context, matchFormArray).map(
      field => field.id,
    ),
  );
  const result: Values = {...source};

  matchFormArray.forEach(field => {
    if (result[field.id] === undefined) {
      return;
    }

    if (!visible.has(field.id)) {
      delete result[field.id];
      return;
    }

    if (field.fieldType !== 'checkbox') {
      return;
    }

    const shown = getVisibleOptions(field, context, matchFormArray);
    result[field.id] = parseArrayValue(result[field.id]).filter(item => {
      const option = findFieldOptionByValue(field, item);

      // An unrecognized stored value is left as it is.
      return !option || shown?.includes(option);
    });
  });

  if (isCohenPreferenceHidden(source)) {
    delete result.matchIsWantCohen;
  }

  return result as T;
};
