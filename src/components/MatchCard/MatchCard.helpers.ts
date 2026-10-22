import {getDefaultProfileImage} from '../../utils/generalFunction';
import {MatchCardType} from './MatchCard.type';

export const cleanLine = (label: string, value?: string | number) => {
  const cleanValue = String(value || '').trim();
  return cleanValue ? `${label}: ${cleanValue}` : '';
};

export const formatMoney = (value?: string | number) => {
  const cleanValue = String(value || '').replace(/[^\d]/g, '');

  if (!cleanValue) {
    return '';
  }

  return Number(cleanValue).toLocaleString('he-IL');
};

export const getCardImages = (card: MatchCardType) => {
  const normalizedImages = Array.isArray(card.images)
    ? card.images.filter(image => typeof image === 'string' && image.trim())
    : [];

  return normalizedImages.length
    ? normalizedImages
    : [getDefaultProfileImage(card.gender)];
};

export const isShareableImageUri = (image: string) =>
  /^https?:\/\//i.test(image) || /^data:image\//i.test(image);

export const getGenderKey = (gender?: string) => {
  const normalizedGender = String(gender || '')
    .trim()
    .toLowerCase();

  if (normalizedGender === 'male' || normalizedGender === 'זכר') {
    return 'male';
  }

  if (normalizedGender === 'female' || normalizedGender === 'נקבה') {
    return 'female';
  }

  return undefined;
};

export const getMeetingStatusText = (meetingStatus?: string, gender?: string) => {
  const genderKey = getGenderKey(gender);

  if (meetingStatus === 'busy') {
    return genderKey === 'male' ? 'תפוס' : 'תפוסה';
  }

  if (meetingStatus === 'available') {
    return genderKey === 'male' ? 'פנוי' : 'פנויה';
  }

  return 'notSet';
};
