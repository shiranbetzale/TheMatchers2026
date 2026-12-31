// Selections and ranges the form requires. A request may leave one out (older app
// versions, partial updates), but may not send it empty over a saved value.

const FIELDS = [
  'education',
  'matchArea',
  'matchBeardType',
  'matchBodyStructure',
  'matchClothes',
  'matchCountOfChildren',
  'matchEducation',
  'matchHashkafa',
  'matchRangeAges',
  'matchRangeHeights',
  'matchStatus',
  'matchTypeOfPhone',
  'matchWhatWorks',
];
// Shown only to a female candidate.
const FEMALE_ONLY_FIELDS = new Set(['matchBeardType', 'matchClothes']);

// Partner statuses without children, as stored by current and older app versions.
const WITHOUT_CHILDREN = new Set(['1', '2', '3', 'single', 'widower', 'divorced']);
// Divorced partner statuses are not offered to a male Cohen.
const HIDDEN_FROM_MALE_COHEN = new Set([
  '3', '5', 'divorced', 'divorcedWithChildren',
]);

const isEmpty = value =>
  [undefined, null, '', '[]'].includes(value) ||
  (Array.isArray(value) && value.length === 0);

const genderIn = (gender, values) =>
  values.includes(String(gender || '').trim().toLowerCase());

// Whether the partner children count has any effect. A status that is not
// recognized counts as "with children", so the count stays protected.
function isChildrenCountApplicable({matchStatus, gender, isCohen}) {
  const isMaleCohen =
    genderIn(gender, ['male', 'זכר', '1']) && String(isCohen) === 'true';

  return []
    .concat(matchStatus || [])
    .map(String)
    .filter(status => !(isMaleCohen && HIDDEN_FROM_MALE_COHEN.has(status)))
    .some(status => !WITHOUT_CHILDREN.has(status));
}

// `stored` is the profile being edited, if any.
function assertRequiredGroups(updates, stored) {
  const valueOf = key => (key in updates ? updates[key] : stored?.[key]);

  for (const field of FIELDS) {
    if (
      !(field in updates) ||
      !isEmpty(updates[field]) ||
      (stored && isEmpty(stored[field])) ||
      (FEMALE_ONLY_FIELDS.has(field) &&
        !genderIn(valueOf('gender'), ['female', 'נקבה', '2'])) ||
      (field === 'matchCountOfChildren' &&
        !isChildrenCountApplicable({
          matchStatus: valueOf('matchStatus'),
          gender: valueOf('gender'),
          isCohen: valueOf('isCohen'),
        }))
    ) {
      continue;
    }

    const error = new Error(`Missing required field: ${field}`);
    error.status = 400;
    error.field = field;
    throw error;
  }
}

module.exports = {assertRequiredGroups, isChildrenCountApplicable};
