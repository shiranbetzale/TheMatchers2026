export const parseJsonArray = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.map(item => String(item));
  }

  if (value === undefined || value === null || value === '') {
    return [];
  }

  try {
    const parsed = JSON.parse(String(value));

    if (Array.isArray(parsed)) {
      return parsed.map(item => String(item));
    }
  } catch {
    return String(value)
      .split(',')
      .map(item => item.trim())
      .filter(Boolean);
  }

  return [];
};

export const parseRange = (value: unknown): [number, number] | null => {
  const values = parseJsonArray(value).map(Number);

  if (values.length !== 2 || values.some(item => !Number.isFinite(item))) {
    return null;
  }

  return [Math.min(values[0], values[1]), Math.max(values[0], values[1])];
};

export const normalizeId = (
  value: unknown,
  map: Record<string, string> = {},
) => {
  const rawValue = String(value || '').trim();
  const normalized = rawValue.toLowerCase().replace(/\s+/g, '');

  return map[rawValue] ?? map[normalized] ?? rawValue;
};

export const normalizePhone = (value: unknown) =>
  String(value || '').replace(/\D/g, '');

export const getProfilePhone = (profile: any) => normalizePhone(profile?.phone);

export const normalizeGender = (value: unknown) => {
  const gender = String(value || '').trim().toLowerCase();

  if (gender === '1' || gender === 'male' || gender === 'זכר') {
    return 'male';
  }

  if (gender === '2' || gender === 'female' || gender === 'נקבה') {
    return 'female';
  }

  return '';
};

export const normalizeHeight = (height: unknown) => {
  const value = Number(String(height || '').replace(/[^\d.]/g, ''));

  if (!Number.isFinite(value) || value <= 0) {
    return 0;
  }

  return value < 3 ? Math.round(value * 100) : Math.round(value);
};

export const isWithinRange = (
  value: number,
  range: [number, number] | null,
) =>
  Boolean(
    range &&
      Number.isFinite(value) &&
      value > 0 &&
      value >= range[0] &&
      value <= range[1],
  );

export const normalizeText = (value: unknown) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');

export const normalizeCity = (value: unknown) =>
  String(value || '')
    .trim()
    .replace(/[־-]/g, ' ')
    .replace(/\s+/g, '');

export const sameCity = (first: unknown, second: unknown) => {
  const city = normalizeCity(first);
  return Boolean(city) && city === normalizeCity(second);
};

export const isTrueValue = (value: unknown) => String(value) === 'true';

export const isFalseValue = (value: unknown) => String(value) === 'false';

export const getProfileId = (profile: any) =>
  String(profile?._id || profile?.id || profile?.profileId || '');
