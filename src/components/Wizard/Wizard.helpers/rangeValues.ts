import {WizardFormValues} from '../Wizard.type';

export const stringifyProfileImages = (images: unknown) => {
  if (!Array.isArray(images)) {
    return undefined;
  }

  return JSON.stringify(
    images
      .map(image => {
        if (typeof image === 'string') {
          return {uri: image};
        }

        if (image && typeof image === 'object' && 'uri' in image) {
          return image;
        }

        return null;
      })
      .filter(Boolean),
  );
};

export const parsePositiveInteger = (value?: string | number) => {
  const numberValue = Number(String(value || '').replace(/[^\d]/g, ''));

  return Number.isFinite(numberValue) && numberValue > 0 ? numberValue : null;
};

export const parseHeightInCm = (value?: string | number) => {
  const cleanValue = String(value || '').trim();

  if (!cleanValue) {
    return null;
  }

  if (/^\d{3}$/.test(cleanValue)) {
    return Number(cleanValue);
  }

  if (/^[1-2]\.\d{1,2}$/.test(cleanValue)) {
    return Math.round(Number(cleanValue) * 100);
  }

  const digits = cleanValue.replace(/[^\d]/g, '');

  return digits.length === 3 ? Number(digits) : null;
};

export const hasRangeValue = (value?: string) => {
  if (!value) {
    return false;
  }

  try {
    const parsed = JSON.parse(value);

    return Array.isArray(parsed) && parsed.length === 2;
  } catch {
    return String(value).trim().length > 0;
  }
};

export const parseRangeValue = (value?: string) => {
  if (!value) {
    return null;
  }

  try {
    const parsed = JSON.parse(value);

    if (
      Array.isArray(parsed) &&
      parsed.length === 2 &&
      parsed.every(item => Number.isFinite(Number(item)))
    ) {
      return parsed.map(item => Number(item));
    }
  } catch {
    return null;
  }

  return null;
};

export const buildHeightRangeDefault = (heightInCm: number) => [
  heightInCm,
  Math.min(heightInCm + 10, 200),
];

export const isSameRange = (value: string | undefined, range: number[]) => {
  const parsedRange = parseRangeValue(value);

  return Boolean(
    parsedRange &&
    parsedRange.length === range.length &&
    parsedRange.every((item, index) => item === range[index]),
  );
};

export const applyCandidateRangeDefaults = (
  values: WizardFormValues,
  previousValues?: WizardFormValues,
): WizardFormValues => {
  const nextValues = {...values};
  const age = parsePositiveInteger(nextValues.age);
  const heightInCm = parseHeightInCm(nextValues.hight);
  const previousHeightInCm = parseHeightInCm(previousValues?.hight);

  if (age && !hasRangeValue(nextValues.matchRangeAges)) {
    nextValues.matchRangeAges = JSON.stringify([age, Math.min(age + 10, 90)]);
  }

  if (heightInCm) {
    const nextHeightRange = buildHeightRangeDefault(heightInCm);
    const previousHeightRange = previousHeightInCm
      ? buildHeightRangeDefault(previousHeightInCm)
      : null;
    const shouldUpdateHeightRange =
      !hasRangeValue(nextValues.matchRangeHeights) ||
      Boolean(
        previousHeightRange &&
        isSameRange(nextValues.matchRangeHeights, previousHeightRange),
      );

    if (shouldUpdateHeightRange) {
      nextValues.matchRangeHeights = JSON.stringify(nextHeightRange);
    }
  }

  return nextValues;
};
