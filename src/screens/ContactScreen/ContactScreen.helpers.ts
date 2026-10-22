export type ContactResponse = {
  ok?: boolean;
  saved?: boolean;
};

export type ContactDetails = {
  name: string;
  email: string;
  phone: string;
};

export const EMPTY_CONTACT_DETAILS: ContactDetails = {
  name: '',
  email: '',
  phone: '',
};

export const normalizeIsraeliPhone = (value?: string) => {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.startsWith('972') ? `0${digits.slice(3)}` : digits;
};

export const isValidEmail = (value: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export const isValidPhone = (value: string) => {
  const cleanPhone = value.trim();

  if (!cleanPhone) {
    return true;
  }

  return /^05\d{8}$/.test(cleanPhone);
};
