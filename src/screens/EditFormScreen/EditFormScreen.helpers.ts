import {MatchCardType} from '../../components/MatchCard/MatchCard.type';

export const normalizeStatus = (status?: string) => {
  const statusMap: Record<string, string> = {
    single: 'singleStatus',
    divorced: 'divorcedStatus',
    widower: 'widowedStatus',
    active: '',
    archived: '',
  };

  return status ? (statusMap[status] ?? status) : '';
};

export const denormalizeStatus = (status?: string) => {
  const statusMap: Record<string, string> = {
    '': '',
    '1': 'single',
    '2': 'widower',
    '3': 'divorced',
    '4': 'widowerWithChildren',
    '5': 'divorcedWithChildren',
    singleStatus: 'single',
    divorcedStatus: 'divorced',
    widowedStatus: 'widower',
    widowedWithChildrenStatus: 'widowerWithChildren',
    divorcedWithChildrenStatus: 'divorcedWithChildren',
    single: 'single',
    divorced: 'divorced',
    widower: 'widower',
  };

  return status ? (statusMap[status] ?? status) : '';
};

export const normalizeGender = (gender?: string) => {
  const genderMap: Record<string, string> = {
    male: 'male',
    female: 'female',
  };

  return gender ? (genderMap[gender] ?? gender) : '';
};

export const denormalizeGender = (gender?: string) => {
  const genderMap: Record<string, string> = {
    '1': 'male',
    '2': 'female',
    male: 'male',
    female: 'female',
    זכר: 'male',
    נקבה: 'female',
  };

  return gender ? (genderMap[gender] ?? gender) : '';
};

export const normalizePhone = (phone?: string) =>
  String(phone || '').replace(/\D/g, '');

export const normalizeName = (value?: string) =>
  String(value || '')
    .trim()
    .toLowerCase();

export const getGenderKey = (gender?: string) => {
  const normalizedGender = denormalizeGender(gender);

  return normalizedGender === 'male' || normalizedGender === 'female'
    ? normalizedGender
    : undefined;
};

export const getProfileId = (
  profile?: Record<string, unknown> | MatchCardType,
) =>
  String(
    (profile as any)?.profileId ||
      (profile as any)?._id ||
      (profile as any)?.id ||
      '',
  ).trim();

export const getRelationshipStatusTextKey = (
  status: 'engaged' | 'married' | '',
  gender?: string,
) => {
  const genderKey = getGenderKey(gender);

  if (status === 'engaged') {
    return genderKey === 'male'
      ? 'engagedStatusMale'
      : genderKey === 'female'
        ? 'engagedStatusFemale'
        : 'engagedStatus';
  }

  if (status === 'married') {
    return genderKey === 'male'
      ? 'marriedStatusMale'
      : genderKey === 'female'
        ? 'marriedStatusFemale'
        : 'marriedStatus';
  }

  return '';
};

export const safeNumber = (value?: string) => {
  const numberValue = Number(value);

  return Number.isFinite(numberValue) ? numberValue : 0;
};

export const buildMatchmakerOptions = (users: any[], profiles: any[]) => {
  const matchmakerMap = new Map<string, string>();

  users.forEach(user => {
    const userId = String(user.id || user._id || '').trim();
    const userName = String(user.fullName || user.name || '').trim();
    const userRole = String(user.role || '').trim();

    if (
      userId &&
      userName &&
      (userRole === 'matchmaker' || userRole === 'admin')
    ) {
      matchmakerMap.set(userId, userName);
    }
  });

  profiles.forEach(profile => {
    const assignedMatchmaker = String(profile.assignedMatchmaker || '').trim();
    const matcherName = String(profile.matcherName || '').trim();

    if (assignedMatchmaker && matcherName) {
      matchmakerMap.set(assignedMatchmaker, matcherName);
    }
  });

  return Array.from(matchmakerMap.entries()).map(
    ([matchmakerId, matcherName], index) => ({
      id: index + 1,
      name: 'collaborationMatchmaker',
      label: matcherName,
      value: matchmakerId,
    }),
  );
};
