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

// What an age or height preference shows before one is saved. It is a suggestion
// only: nothing is stored until the person chooses a range.
export const getSuggestedRange = (
  fieldId: string,
  values: WizardFormValues,
): number[] | undefined => {
  if (fieldId === 'matchRangeAges') {
    const age = parsePositiveInteger(values.age);

    return age ? [age, Math.min(age + 10, 90)] : undefined;
  }

  if (fieldId === 'matchRangeHeights') {
    const heightInCm = parseHeightInCm(values.hight);

    return heightInCm
      ? [heightInCm, Math.min(heightInCm + 10, 200)]
      : undefined;
  }

  return undefined;
};
