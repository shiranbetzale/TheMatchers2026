import {getLegacyNameValues} from '../../../utils/personName';
import {MatchCardType} from '../../MatchCard/MatchCard.type';
import {WizardFormValues} from '../Wizard.type';
import {getAllWizardFields} from './fieldDefaults';
import {normalizeStatusForWizard} from './genderStatus';
import {applyWizardOptionIds} from './optionIds';
import {applyCandidateRangeDefaults, stringifyProfileImages} from './rangeValues';

export const getWizardValuesFromCard = (
  card?: MatchCardType,
): WizardFormValues => {
  if (!card) {
    return {};
  }

  return applyCandidateRangeDefaults(
    applyWizardOptionIds({
      fullName: card.name || '',
      age: card.age ? String(card.age) : '',
      hight: card.height || '',
      city: card.city || '',
      gender: card.gender || '',
      status: normalizeStatusForWizard(card.maritalStatus || card.status),
      countOfChildren:
        card.numOfChildren !== undefined ? String(card.numOfChildren) : '',
      phone: card.phone || '',
      mail: card.mail || '',
      isEngaged: String(card.relationshipStatus === 'engaged'),
      isMarried: String(card.relationshipStatus === 'married'),
      partnerName: card.partnerName || '',
      partnerProfileId: card.partnerProfileId || '',
      partnerOutsideApp: String(Boolean(card.partnerOutsideApp)),
      collaborationMatchmaker: card.collaborationMatchmaker || '',
      assignedMatchmaker: card.assignedMatchmaker || '',
      matchRangeAges: card.matchRangeAges || '',
      matchRangeHeights: card.matchRangeHeights || '',
      ...(stringifyProfileImages(card.images)
        ? {images: stringifyProfileImages(card.images)}
        : {}),
      ...(card.mainImageIndex !== undefined
        ? {mainImageIndex: String(card.mainImageIndex)}
        : {}),
    }),
  );
};

export const getWizardValuesFromProfile = (
  profile: Record<string, unknown>,
): WizardFormValues => {
  const fields = getAllWizardFields();
  const fieldIds = new Set(fields.map(field => field.id));
  const relationshipStatus = String(profile.relationshipStatus || '');
  const values: WizardFormValues = {};

  fieldIds.forEach(fieldId => {
    const rawValue = profile[fieldId];

    if (rawValue === undefined || rawValue === null) {
      return;
    }

    if (typeof rawValue === 'boolean') {
      values[fieldId] = String(rawValue);
      return;
    }

    if (Array.isArray(rawValue)) {
      values[fieldId] = JSON.stringify(rawValue);
      return;
    }

    values[fieldId] = String(rawValue);
  });

  return applyCandidateRangeDefaults(
    applyWizardOptionIds({
      ...values,
      ...getLegacyNameValues({
        ...values,
        fullName: profile.fullName || profile.name,
      }),
      fullName: String(
        profile.fullName || profile.name || values.fullName || '',
      ),
      gender: String(profile.gender || values.gender || ''),
      age:
        profile.age !== undefined && profile.age !== null
          ? String(profile.age)
          : values.age || '',
      hight: String(profile.hight || profile.height || values.hight || ''),
      city: String(profile.city || values.city || ''),
      status: normalizeStatusForWizard(
        String(profile.maritalStatus || profile.status || values.status || ''),
      ),
      countOfChildren:
        profile.countOfChildren !== undefined &&
        profile.countOfChildren !== null
          ? String(profile.countOfChildren)
          : values.countOfChildren || '',
      phone: String(profile.phone || values.phone || ''),
      mail: String(profile.mail || profile.email || values.mail || ''),
      isEngaged: String(relationshipStatus === 'engaged'),
      isMarried: String(relationshipStatus === 'married'),
      partnerName: String(profile.partnerName || ''),
      partnerProfileId: String(profile.partnerProfileId || ''),
      partnerOutsideApp:
        profile.partnerOutsideApp !== undefined
          ? String(Boolean(profile.partnerOutsideApp))
          : 'false',
      collaborationMatchmaker: String(profile.collaborationMatchmaker || ''),
      assignedMatchmaker: String(profile.assignedMatchmaker || ''),
      ...(stringifyProfileImages(profile.images)
        ? {images: stringifyProfileImages(profile.images)}
        : {}),
      ...(profile.mainImageIndex !== undefined &&
      profile.mainImageIndex !== null
        ? {mainImageIndex: String(profile.mainImageIndex)}
        : {}),
    }),
  );
};
