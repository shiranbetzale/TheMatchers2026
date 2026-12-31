import {getGenderDependentResetValues} from '../../../screens/Step1Screen/Step1Screen.helpers';
import {isChildrenCountApplicable} from '../../../utils/MatchFormFields/childrenCount';
import {WizardFormValues} from '../Wizard.type';
import {buildProfilePayload, ProfilePayload} from './payload';

// The card as it was loaded for editing.
export type EditBaseline = {
  values: WizardFormValues;
  // Range fields the saved card has. The others only show a suggested range.
  storedRanges: string[];
};

// What the person did in this edit, as opposed to what the form did by itself.
export type UserEdits = {edited: Set<string>; cleared: Set<string>};

export const RANGE_FIELD_IDS = ['matchRangeAges', 'matchRangeHeights'];

const RELATIONSHIP_INPUTS = [
  'isEngaged',
  'isMarried',
  'partnerName',
  'partnerProfileId',
  'partnerOutsideApp',
  'collaborationMatchmaker',
];
const RELATIONSHIP_KEYS = [
  'relationshipStatus',
  'partnerName',
  'partnerProfileId',
  'partnerOutsideApp',
  'collaborationMatchmaker',
];

// Keys that are only meaningful when sent together.
const LINKED_KEYS = [
  ['fullName', 'firstName', 'lastName'],
  ['status', 'maritalStatus'],
];

// Never emptied by the generic rule: required identity, or handled on their own.
const NOT_CLEARABLE = new Set([
  'fullName',
  'firstName',
  'lastName',
  'phone',
  'gender',
  'status',
  'matchCountOfChildren',
  ...RELATIONSHIP_INPUTS,
]);

// Answers the form resets when the field they depend on changes.
const DEPENDENTS: Record<string, string[]> = {
  gender: Object.keys(getGenderDependentResetValues()),
  zerem: ['hasidut', 'tribe'],
  matchZerem: ['matchHasidut', 'matchTribe'],
  status: ['matchIsWantCohen'],
};

export const isEmptyValue = (value: unknown) =>
  value === undefined ||
  value === null ||
  value === '' ||
  value === '[]' ||
  (Array.isArray(value) && value.length === 0);

const comparable = (value: unknown) =>
  isEmptyValue(value) ? '' : JSON.stringify(value);

// An update keeps every field it does not mention. Only what changed is sent,
// so untouched and never-loaded data stays as it is on the server.
export const buildEditPayload = (
  values: WizardFormValues,
  baseline: EditBaseline,
  edits: UserEdits,
): ProfilePayload => {
  const next = buildProfilePayload(values);
  const previous = buildProfilePayload(baseline.values);
  const changes: ProfilePayload = {};

  Object.keys(next).forEach(key => {
    if (comparable(next[key]) !== comparable(previous[key])) {
      changes[key] = next[key];
    }
  });

  LINKED_KEYS.forEach(keys => {
    if (keys.some(key => key in changes)) {
      keys
        .filter(key => key in next)
        .forEach(key => {
          changes[key] = next[key];
        });
    }
  });

  RELATIONSHIP_KEYS.forEach(key => delete changes[key]);
  const relationshipChanged = RELATIONSHIP_INPUTS.some(
    key =>
      String(values[key] || 'false') !== String(baseline.values[key] || 'false'),
  );
  if (relationshipChanged) {
    RELATIONSHIP_KEYS.forEach(key => {
      changes[key] = next[key];
    });
  }

  const resetByChange = new Set(
    Object.entries(DEPENDENTS)
      .filter(([source]) => source in changes)
      .flatMap(([, dependents]) => dependents),
  );
  Object.keys(baseline.values).forEach(key => {
    if (
      !key.endsWith('OptionId') &&
      !NOT_CLEARABLE.has(key) &&
      !isEmptyValue(baseline.values[key]) &&
      isEmptyValue(values[key]) &&
      (edits.cleared.has(key) || resetByChange.has(key))
    ) {
      changes[key] = Array.isArray(next[key]) ? [] : '';
    }
  });

  // A suggested range is saved only when the person set it.
  RANGE_FIELD_IDS.forEach(id => {
    if (!baseline.storedRanges.includes(id) && !edits.edited.has(id)) {
      delete changes[id];
    }
  });

  if (
    !isEmptyValue(baseline.values.matchCountOfChildren) &&
    values.matchStatus &&
    !isChildrenCountApplicable(values)
  ) {
    changes.matchCountOfChildren = '';
  }

  return changes;
};
