import {parseArrayValue} from './GenerateField/parseValue';

const mergedLabels = new Set([
  'matriculation',
  'chitzimeducation',
  'chitzim',
  'בגרות',
  'חוצים',
  'בגרות / חוצים',
  'matriculation / chitzim',
]);

export const educationSelections = (
  field: 'education' | 'matchEducation',
  value: unknown,
) => {
  // On a candidate's own card, 5 means twelve years of schooling.
  const oldChitzimId = field === 'education' ? '6' : '5';
  const ids = parseArrayValue(value).map(item => {
    const key = item.trim().toLowerCase();
    return key === oldChitzimId || mergedLabels.has(key) ? '3' : item;
  });
  return [...new Set(ids)];
};
