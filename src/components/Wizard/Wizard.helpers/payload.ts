import {
  LEGACY_EMPTY_KEY,
  normalizeWizardFieldValue,
} from '../../../utils/formCompletion';
import {isChildrenCountApplicable} from '../../../utils/MatchFormFields/childrenCount';
import {applyNameToPayload} from '../../../utils/personName';
import {WizardFormValues} from '../Wizard.type';
import {normalizeGenderForPayload, normalizeStatusForPayload} from './genderStatus';

export type ProfilePayload = Record<string, unknown>;

export const buildProfilePayload = (
  values: WizardFormValues,
): ProfilePayload => {
  const entries = Object.entries(values).filter(([key, value]) => {
    if (key.endsWith('OptionId')) {
      return false;
    }

    if (value === undefined || value === null) {
      return false;
    }

    return String(value).trim().length > 0;
  });

  const payload: ProfilePayload = Object.fromEntries(
    entries.map(([key, value]) => [
      key,
      normalizeWizardFieldValue(key, String(value)),
    ]),
  );

  if (typeof payload.images === 'string') {
    try {
      payload.images = JSON.parse(payload.images);
    } catch {
      payload.images = [];
    }
  }

  Object.entries(payload).forEach(([key, value]) => {
    if (typeof value !== 'string' || key === 'images') {
      return;
    }

    try {
      const parsedValue = JSON.parse(value);

      if (Array.isArray(parsedValue)) {
        payload[key] = parsedValue;
      }
    } catch {
      // Keep regular strings as-is.
    }
  });

  applyNameToPayload(payload, values);

  if (values.gender) {
    payload.gender = normalizeGenderForPayload(values);
  }

  if (values.status) {
    const normalizedStatus = normalizeStatusForPayload(values);

    payload.status = normalizedStatus;
    payload.maritalStatus = normalizedStatus;
  }

  const relationshipStatus =
    values.isMarried === 'true'
      ? 'married'
      : values.isEngaged === 'true'
        ? 'engaged'
        : '';
  const partnerName = String(values.partnerName || '').trim();

  if (relationshipStatus) {
    payload.relationshipStatus = relationshipStatus;
    payload.partnerName = partnerName;
    payload.partnerProfileId = values.partnerProfileId || undefined;
    payload.partnerOutsideApp = values.partnerOutsideApp === 'true';
    payload.collaborationMatchmaker =
      values.collaborationMatchmaker || undefined;
  } else {
    payload.relationshipStatus = undefined;
    payload.partnerName = '';
    payload.partnerProfileId = undefined;
    payload.partnerOutsideApp = false;
    payload.collaborationMatchmaker = undefined;
  }

  if (!isChildrenCountApplicable(values)) {
    delete payload.matchCountOfChildren;
  }

  delete payload[LEGACY_EMPTY_KEY];
  delete payload.isEngaged;
  delete payload.isMarried;

  return payload;
};
