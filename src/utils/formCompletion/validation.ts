import {PHONE_FIELD_IDS, EMAIL_FIELD_IDS} from './fieldIdSets';

const normalizePhoneDigits = (value: string) => value.replace(/\D/g, '');

const isValidIsraeliMobilePhone = (value: string) => {
  const digits = normalizePhoneDigits(value);

  return /^05\d{8}$/.test(digits) || /^9725\d{8}$/.test(digits);
};

export const validateWizardField = (
  id: string,
  value: string,
  values: Record<string, string> = {},
) => {
  const cleanValue = String(value || '').trim();

  if (!cleanValue) {
    return '';
  }

  if (PHONE_FIELD_IDS.has(id)) {
    return isValidIsraeliMobilePhone(cleanValue) ? '' : 'invalidPhone';
  }

  if (EMAIL_FIELD_IDS.has(id)) {
    const normalizedEmail = cleanValue.toLowerCase();

    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
      ? ''
      : 'invalidEmail';
  }

  if (id === 'hight') {
    const isMetersFormat = /^([1-2])\.(\d{1,2})$/.test(cleanValue);
    const isCentimetersFormat = /^\d{3}$/.test(cleanValue);

    if (!isMetersFormat && !isCentimetersFormat) {
      return 'invalidHeight';
    }

    const heightInCm = isMetersFormat
      ? Number(cleanValue) * 100
      : Number(cleanValue);

    return heightInCm >= 120 && heightInCm <= 220 ? '' : 'invalidHeight';
  }

  if (id === 'hozerBitshoveAge') {
    if (!/^\d+$/.test(cleanValue)) {
      return 'invalidBaalTeshuvaAge';
    }

    const baalTeshuvaAge = Number(cleanValue);
    const age = Number(values.age);

    if (baalTeshuvaAge < 0) {
      return 'invalidBaalTeshuvaAge';
    }

    if (Number.isFinite(age) && age > 0 && baalTeshuvaAge > age) {
      return 'invalidBaalTeshuvaAge';
    }
  }

  return '';
};

export const normalizeWizardFieldValue = (id: string, value: string) => {
  const cleanValue = String(value || '').trim();

  if (PHONE_FIELD_IDS.has(id)) {
    return normalizePhoneDigits(cleanValue);
  }

  if (EMAIL_FIELD_IDS.has(id)) {
    return cleanValue.toLowerCase();
  }

  if (id !== 'hight') {
    return value;
  }

  if (/^\d{3}$/.test(cleanValue)) {
    return `${cleanValue[0]}.${cleanValue.slice(1)}`;
  }

  return value;
};
