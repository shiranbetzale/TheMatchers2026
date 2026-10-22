export const NO_MATCHER_FILTER_VALUE = 'noMatcher';

export const getGenderKey = (gender?: string) => {
  const normalizedGender = String(gender || '')
    .trim()
    .toLowerCase();

  if (
    normalizedGender === 'male' ||
    normalizedGender === 'זכר' ||
    normalizedGender === '1'
  ) {
    return 'male';
  }

  if (
    normalizedGender === 'female' ||
    normalizedGender === 'נקבה' ||
    normalizedGender === '2'
  ) {
    return 'female';
  }

  return undefined;
};

export const getRelationshipStatusTextKey = (
  status?: 'engaged' | 'married',
  gender?: string,
) => {
  const genderKey = getGenderKey(gender);

  if (status === 'married') {
    return genderKey === 'male'
      ? 'marriedStatusMale'
      : genderKey === 'female'
        ? 'marriedStatusFemale'
        : 'marriedStatus';
  }

  return genderKey === 'male'
    ? 'engagedStatusMale'
    : genderKey === 'female'
      ? 'engagedStatusFemale'
      : 'engagedStatus';
};
