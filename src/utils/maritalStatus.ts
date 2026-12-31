import {personalDetailsFields} from './DetailsFormFields/personalDetails';
import {findFieldOptionByValue} from './formCompletion/optionMatching';
import {normalizeProfileStatus} from './generalFunction/profileStatus';
import {STATUS_MAP} from './matchScoring/maps';
import {normalizeId} from './matchScoring/normalize';

const statusField = personalDetailsFields.find(field => field.id === 'status');

// The option id ('1' to '5') of a marital status, or '' for anything else,
// including the lifecycle values `active` and `archived`.
export const toMaritalStatusId = (value: unknown) => {
  // Empty for `active` and `archived`.
  const status = normalizeProfileStatus(value);

  if (!status) {
    return '';
  }

  const id = normalizeId(status, STATUS_MAP);

  if (/^[1-5]$/.test(id)) {
    return id;
  }

  const option = findFieldOptionByValue(statusField, status);

  return option ? String(option.id) : '';
};

// `status` also holds the card's lifecycle state, which a restore or an unlinked
// partner writes over the marital status. `maritalStatus` keeps it.
export const getMaritalStatusId = (profile: {
  maritalStatus?: unknown;
  status?: unknown;
}) =>
  toMaritalStatusId(profile?.maritalStatus) ||
  toMaritalStatusId(profile?.status);
