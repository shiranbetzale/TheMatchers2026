// Whether the partner children count applies to a candidate.

// Partner statuses without children, as stored by current and older app versions.
const WITHOUT_CHILDREN = new Set(['1', '2', '3', 'single', 'widower', 'divorced']);
// Divorced partner statuses are not offered to a male Cohen.
const HIDDEN_FROM_MALE_COHEN = new Set([
  '3', '5', 'divorced', 'divorcedWithChildren',
]);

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

module.exports = {isChildrenCountApplicable};
