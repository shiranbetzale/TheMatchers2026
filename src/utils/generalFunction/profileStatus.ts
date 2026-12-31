import {BackendProfile} from './types';
import {normalizeLookupKey} from './stringUtils';
import {normalizeGenderKey} from './genderUtils';

export const getRelationshipStatus = (profile: BackendProfile) => {
  const relationshipStatus = String(profile.relationshipStatus || '').trim();
  const archivedReason = normalizeLookupKey(profile.archivedReason);

  if (
    relationshipStatus === 'single' ||
    relationshipStatus === 'engaged' ||
    relationshipStatus === 'married'
  ) {
    return relationshipStatus;
  }

  if (archivedReason === 'married') {
    return 'married';
  }

  if (archivedReason === 'engaged') {
    return 'engaged';
  }

  return 'single';
};

const PROFILE_STATUS_ALIASES: Record<string, string[]> = {
  single: ['single'],
  singleStatus: ['singleStatus', 'singleStatusMale', 'singleStatusFemale'],
  divorced: ['divorced'],
  divorcedStatus: ['divorcedStatus', 'divorcedStatusMale', 'divorcedStatusFemale'],
  widower: ['widower'],
  widowedStatus: ['widowedStatus', 'widowedStatusMale', 'widowedStatusFemale'],
  widowedWithChildrenStatus: [
    'widowerWithChildren',
    'widowedWithChildrenStatus',
    'widowedWithChildrenStatusMale',
    'widowedWithChildrenStatusFemale',
  ],
  divorcedWithChildrenStatus: [
    'divorcedWithChildren',
    'divorcedWithChildrenStatus',
    'divorcedWithChildrenStatusMale',
    'divorcedWithChildrenStatusFemale',
  ],
};

const PROFILE_STATUS_ALIAS_MAP = Object.entries(PROFILE_STATUS_ALIASES).reduce<
  Record<string, string>
>((result, [status, aliases]) => {
  aliases.forEach(alias => {
    result[normalizeLookupKey(alias)] = status;
  });

  return result;
}, {});

export const normalizeProfileStatus = (status: unknown) => {
  const normalized = String(status || '').trim();
  const statusKey = normalizeLookupKey(normalized);

  if (!normalized || statusKey === 'active' || statusKey === 'archived') {
    return '';
  }

  return PROFILE_STATUS_ALIAS_MAP[statusKey] ?? normalized;
};

const getGenderedStatusKey = (status: string, gender: unknown) => {
  const genderKey = normalizeGenderKey(gender);

  if (!genderKey) {
    return status;
  }

  const statusMap: Record<string, Record<'male' | 'female', string>> = {
    single: {
      male: 'singleStatusMale',
      female: 'singleStatusFemale',
    },
    singleStatus: {
      male: 'singleStatusMale',
      female: 'singleStatusFemale',
    },
    divorced: {
      male: 'divorcedStatusMale',
      female: 'divorcedStatusFemale',
    },
    divorcedStatus: {
      male: 'divorcedStatusMale',
      female: 'divorcedStatusFemale',
    },
    widower: {
      male: 'widowedStatusMale',
      female: 'widowedStatusFemale',
    },
    widowedStatus: {
      male: 'widowedStatusMale',
      female: 'widowedStatusFemale',
    },
    widowedWithChildrenStatus: {
      male: 'widowedWithChildrenStatusMale',
      female: 'widowedWithChildrenStatusFemale',
    },
    divorcedWithChildrenStatus: {
      male: 'divorcedWithChildrenStatusMale',
      female: 'divorcedWithChildrenStatusFemale',
    },
  };

  return statusMap[status]?.[genderKey] ?? status;
};

export const getProfileCardStatus = (profile: BackendProfile) => {
  // The first field that holds a marital status; `active` and `archived` do not.
  const status =
    normalizeProfileStatus(profile.maritalStatus) ||
    normalizeProfileStatus(profile.familyStatus) ||
    normalizeProfileStatus(profile.status);

  if (status) {
    return status;
  }

  const relationshipStatus = String(profile.relationshipStatus || '').trim();

  return relationshipStatus === 'single' ? 'singleStatus' : '';
};

export const getCardStatusText = (
  status: unknown,
  numOfChildren: number | undefined,
  translate: (key: string) => string,
  gender?: unknown,
) => {
  const normalizedStatus = normalizeProfileStatus(status);
  const statusKey = normalizedStatus
    ? getGenderedStatusKey(normalizedStatus, gender)
    : '';
  const statusText = statusKey ? translate(statusKey) : '';

  return `${statusText}${
    statusText && Number(numOfChildren) > 0 ? Number(numOfChildren) : ''
  }`;
};
