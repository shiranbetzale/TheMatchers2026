import {Option} from '../FormFields.type';
import i18n from '../i18n';

export const t = (key?: string | number) => {
  if (key === undefined || key === null) {
    return '';
  }

  const translation = i18n.t(String(key));
  return typeof translation === 'string' && translation !== ''
    ? translation
    : String(key);
};

export const getGenderKey = (contextValues?: Record<string, string>) => {
  const targetGender = String(contextValues?.genderLabelTarget || '').trim();

  if (targetGender === 'male' || targetGender === 'female') {
    return targetGender;
  }

  const gender = String(contextValues?.gender || '')
    .trim()
    .toLowerCase();
  const genderOptionId = String(contextValues?.genderOptionId || '').trim();

  if (
    genderOptionId === '1' ||
    gender === 'male' ||
    gender === 'זכר' ||
    gender === '1'
  ) {
    return 'male';
  }

  if (
    genderOptionId === '2' ||
    gender === 'female' ||
    gender === 'נקבה' ||
    gender === '2'
  ) {
    return 'female';
  }

  return undefined;
};

export const getFieldTextKey = (
  text: string,
  genderTextLabels?: {
    male: string;
    female: string;
  },
  contextValues?: Record<string, string>,
) => {
  const genderKey = getGenderKey(contextValues);

  return genderKey && genderTextLabels?.[genderKey]
    ? genderTextLabels[genderKey]
    : text;
};

export const getOptionLabelKey = (
  option: Option,
  contextValues?: Record<string, string>,
) => {
  const genderKey = getGenderKey(contextValues);

  return genderKey && option.genderLabels?.[genderKey]
    ? option.genderLabels[genderKey]
    : option.label;
};

export const translateOptions = (
  options: Option[] = [],
  contextValues?: Record<string, string>,
) =>
  options.map(option => ({
    ...option,
    originalLabel: option.label,
    label: t(getOptionLabelKey(option, contextValues)),
  }));
