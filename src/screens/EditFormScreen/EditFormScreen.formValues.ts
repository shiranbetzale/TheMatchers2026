import detailsFormArray from '../../utils/DetailsFormFields';
import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import {Option} from '../../utils/FormFields.type';
import i18n from '../../utils/i18n';
import {getLegacyNameValues} from '../../utils/personName';
import {normalizeGender, normalizeStatus} from './EditFormScreen.helpers';

const parseOptionValues = (value: unknown) => {
  if (Array.isArray(value)) {
    return value.map(item => String(item)).filter(Boolean);
  }

  const rawValue = String(value || '').trim();

  if (!rawValue) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawValue);

    if (Array.isArray(parsed)) {
      return parsed.map(item => String(item)).filter(Boolean);
    }
  } catch {
    // Fall through to separator parsing.
  }

  return rawValue
    .split(/[\n,;]+/)
    .map(item => item.trim())
    .filter(Boolean);
};

const getOptionComparableValues = (option: Option) =>
  [
    String(option.id),
    option.label,
    option.name,
    option.genderLabels?.male,
    option.genderLabels?.female,
    i18n.t(option.label),
    option.genderLabels?.male ? i18n.t(option.genderLabels.male) : undefined,
    option.genderLabels?.female ? i18n.t(option.genderLabels.female) : undefined,
  ]
    .filter(Boolean)
    .map(item => String(item));

const normalizeFormOptionValues = (values: Record<string, string>) => {
  const nextValues = {...values};

  detailsFormArray.forEach(field => {
    if (!field.options?.length) {
      return;
    }

    if (field.fieldType === 'checkbox') {
      const selectedValues = parseOptionValues(nextValues[field.id]);

      if (!selectedValues.length) {
        return;
      }

      const selectedOptionIds = selectedValues.map(value => {
        const option = field.options?.find(nextOption =>
          getOptionComparableValues(nextOption).includes(value),
        );

        return option ? String(option.id) : value;
      });

      nextValues[field.id] = JSON.stringify(selectedOptionIds);
      return;
    }

    if (field.fieldType !== 'select' && field.fieldType !== 'radioButton') {
      return;
    }

    const value = String(nextValues[field.id] || '').trim();

    if (!value) {
      return;
    }

    const selectedOption = field.options.find(option =>
      getOptionComparableValues(option).includes(value),
    );

    if (selectedOption) {
      nextValues[field.id] = String(selectedOption.id);
      nextValues[`${field.id}OptionId`] = String(selectedOption.id);
    }
  });

  if (nextValues.gender === '1') {
    nextValues.gender = 'male';
    nextValues.genderOptionId = '1';
  }

  if (nextValues.gender === '2') {
    nextValues.gender = 'female';
    nextValues.genderOptionId = '2';
  }

  return nextValues;
};

export const getInitialFormValues = (card?: MatchCardType) =>
  normalizeFormOptionValues(
    detailsFormArray.reduce<Record<string, string>>(
      (values, item) => {
        if (item.fieldType === 'input' && item.defaultValue !== undefined) {
          values[item.id] = String(item.defaultValue);
        }

        return values;
      },
      {
        ...getLegacyNameValues({fullName: card?.name}),
        fullName: card?.name ?? '',
        gender: normalizeGender(card?.gender),
        age: card?.age !== undefined ? String(card.age) : '',
        hight: card?.height ?? '',
        city: card?.city ?? '',
        status: normalizeStatus((card as any)?.maritalStatus || card?.status),
        countOfChildren:
          card?.numOfChildren !== undefined ? String(card.numOfChildren) : '',
        phone: card?.phone ?? '',
        mail: card?.mail ?? '',
        isEngaged: String(card?.relationshipStatus === 'engaged'),
        isMarried: String(card?.relationshipStatus === 'married'),
        partnerName: card?.partnerName ?? '',
        partnerOutsideApp: String(Boolean(card?.partnerOutsideApp)),
        collaborationMatchmaker: card?.collaborationMatchmaker ?? '',
      },
    ),
  );

export const getProfileFormValues = (profile: Record<string, unknown>) => {
  const fieldIds = new Set(detailsFormArray.map(field => field.id));
  const statusValue = String(profile.maritalStatus || profile.status || '');
  const relationshipStatus = String(profile.relationshipStatus || '');
  const values: Record<string, string> = {};

  fieldIds.forEach(fieldId => {
    const rawValue = profile[fieldId];

    if (rawValue === undefined || rawValue === null) {
      return;
    }

    if (typeof rawValue === 'boolean') {
      values[fieldId] = String(rawValue);
      return;
    }

    if (Array.isArray(rawValue)) {
      values[fieldId] = JSON.stringify(rawValue);
      return;
    }

    values[fieldId] = String(rawValue);
  });

  return normalizeFormOptionValues({
    ...values,
    ...getLegacyNameValues({
      ...values,
      fullName: profile.fullName || profile.name,
    }),
    fullName: String(profile.fullName || profile.name || ''),
    gender: normalizeGender(String(profile.gender || '')),
    age:
      profile.age !== undefined && profile.age !== null
        ? String(profile.age)
        : '',
    hight: String(profile.hight || profile.height || ''),
    city: String(profile.city || ''),
    status: normalizeStatus(statusValue),
    countOfChildren:
      profile.countOfChildren !== undefined && profile.countOfChildren !== null
        ? String(profile.countOfChildren)
        : '',
    phone: String(profile.phone || ''),
    mail: String(profile.mail || profile.email || ''),
    birthDate: profile.birthDate
      ? String(profile.birthDate)
      : values.birthDate || '',
    birthDateHe: String(profile.birthDateHe || values.birthDateHe || ''),
    isEngaged: String(relationshipStatus === 'engaged'),
    isMarried: String(relationshipStatus === 'married'),
    partnerName: String(profile.partnerName || ''),
    partnerOutsideApp:
      profile.partnerOutsideApp !== undefined
        ? String(Boolean(profile.partnerOutsideApp))
        : 'false',
    collaborationMatchmaker: String(profile.collaborationMatchmaker || ''),
  });
};
