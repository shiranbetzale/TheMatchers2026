import {isFieldVisible} from '../formCompletion';
import {parseArrayValue} from '../GenerateField/parseValue';
import {generalPreferenceFields} from './generalPreferences';

const childrenCountField = generalPreferenceFields.find(
  field => field.id === 'matchCountOfChildren',
)!;

// Whether the partner children count applies to these values. Used by the form,
// the save payload and the match score, so the three always agree.
export const isChildrenCountApplicable = (values: {
  matchStatus?: unknown;
  gender?: unknown;
  genderOptionId?: unknown;
  isCohen?: unknown;
}) => {
  const gender = String(values.gender || '')
    .trim()
    .toLowerCase();
  const genderOptionId =
    String(values.genderOptionId || '') ||
    (gender === 'male' || gender === 'זכר' || gender === '1' ? '1' : '');

  return isFieldVisible(
    childrenCountField,
    {
      matchStatus: JSON.stringify(parseArrayValue(values.matchStatus)),
      genderOptionId,
      isCohen: String(values.isCohen ?? ''),
    },
    generalPreferenceFields,
  );
};
