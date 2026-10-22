import {WizardFormValues} from '../Wizard.type';

export const normalizeStatusForWizard = (status?: string) => {
  const normalizedStatus = String(status || '').trim();
  const statusKey = normalizedStatus.toLowerCase();

  if (statusKey === 'archived' || statusKey === 'active') {
    return '';
  }

  const statusMap: Record<string, string> = {
    single: 'singleStatus',
    divorced: 'divorcedStatus',
    widower: 'widowedStatus',
    widowerWithChildren: 'widowedWithChildrenStatus',
    divorcedWithChildren: 'divorcedWithChildrenStatus',
  };

  return normalizedStatus
    ? (statusMap[normalizedStatus] ?? normalizedStatus)
    : '';
};

export const normalizeName = (value?: string) =>
  String(value || '')
    .trim()
    .toLowerCase();

export const normalizePhone = (value?: string) =>
  String(value || '').replace(/\D/g, '');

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

export const getPartnerGenderFromValues = (values: WizardFormValues) => {
  const genderOptionId = String(values.genderOptionId || '').trim();
  const gender = String(values.gender || '')
    .trim()
    .toLowerCase();

  if (genderOptionId === '1' || gender === 'male' || gender === 'זכר') {
    return 'female';
  }

  if (genderOptionId === '2' || gender === 'female' || gender === 'נקבה') {
    return 'male';
  }

  return undefined;
};

export const normalizeGenderForPayload = (values: WizardFormValues) => {
  const genderOptionId = String(values.genderOptionId || '');
  const gender = String(values.gender || '')
    .trim()
    .toLowerCase();

  if (genderOptionId === '1' || gender === 'male' || gender === 'זכר') {
    return 'male';
  }

  if (genderOptionId === '2' || gender === 'female' || gender === 'נקבה') {
    return 'female';
  }

  return values.gender;
};

export const normalizeGenderForWizard = (gender?: string) => {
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

  return String(gender || '');
};

export const normalizeStatusForPayload = (values: WizardFormValues) => {
  const statusByOptionId: Record<string, string> = {
    '1': 'singleStatus',
    '2': 'widowedStatus',
    '3': 'divorcedStatus',
    '4': 'widowedWithChildrenStatus',
    '5': 'divorcedWithChildrenStatus',
  };
  const statusOptionId = String(values.statusOptionId || '');

  return (
    statusByOptionId[statusOptionId] ?? normalizeStatusForWizard(values.status)
  );
};
