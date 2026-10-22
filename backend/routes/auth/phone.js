function normalizePhone(phone) {
  return String(phone || '').replace(/\D/g, '');
}

function normalizeLocalPhone(phone) {
  const normalizedPhone = normalizePhone(phone);

  if (normalizedPhone.startsWith('972')) {
    return `0${normalizedPhone.slice(3)}`;
  }

  return normalizedPhone;
}

function toInternationalPhone(phone) {
  const localPhone = normalizeLocalPhone(phone);

  return localPhone.startsWith('0')
    ? `+972${localPhone.slice(1)}`
    : `+${normalizePhone(localPhone)}`;
}

function buildPhoneLookupValues(phone) {
  const digits = normalizePhone(phone);
  const values = new Set();

  if (digits) {
    values.add(digits);
  }

  if (digits.startsWith('972')) {
    const localPhone = `0${digits.slice(3)}`;
    values.add(localPhone);
    values.add(`+${digits}`);
  } else if (digits.startsWith('0')) {
    const internationalPhone = `972${digits.slice(1)}`;
    values.add(internationalPhone);
    values.add(`+${internationalPhone}`);
  } else if (digits.startsWith('5')) {
    values.add(`0${digits}`);
    values.add(`972${digits}`);
    values.add(`+972${digits}`);
  }

  return Array.from(values).filter(Boolean);
}

module.exports = {
  normalizePhone,
  normalizeLocalPhone,
  toInternationalPhone,
  buildPhoneLookupValues,
};
