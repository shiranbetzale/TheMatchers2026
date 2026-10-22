import {Image} from 'react-native';
import {normalizeLookupKey} from './stringUtils';

const DEFAULT_MALE_PROFILE_IMAGE = Image.resolveAssetSource(
  require('../../assets/images/anonymous-man.png'),
).uri;
const DEFAULT_FEMALE_PROFILE_IMAGE = Image.resolveAssetSource(
  require('../../assets/images/anonymous-woman.png'),
).uri;

export const normalizeGenderKey = (
  gender: unknown,
): 'male' | 'female' | undefined => {
  const normalizedGender = normalizeLookupKey(gender);

  if (['male', 'm', '1', 'זכר', 'בן', 'בחור'].includes(normalizedGender)) {
    return 'male';
  }

  if (['female', 'f', '2', 'נקבה', 'בת', 'בחורה'].includes(normalizedGender)) {
    return 'female';
  }

  return undefined;
};

export const normalizeGender = (
  gender: unknown,
): 'male' | 'female' | undefined => normalizeGenderKey(gender);

export const getDefaultProfileImage = (gender?: string) =>
  normalizeGenderKey(gender) === 'male'
    ? DEFAULT_MALE_PROFILE_IMAGE
    : DEFAULT_FEMALE_PROFILE_IMAGE;
