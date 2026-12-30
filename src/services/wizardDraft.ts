import AsyncStorage from '@react-native-async-storage/async-storage';
import {getSessionUser} from './session';

export type WizardDraftValues = Record<string, string>;

// A draft belongs to the signed-in account, not to a phone number: several
// candidates may share one phone, and a phone match must never mix them up.
const DRAFT_PREFIX = 'candidateWizardDraft:';

const getDraftKey = async () => {
  const sessionUser = await getSessionUser();
  const userId = String(sessionUser?.id || '').trim();

  return userId ? `${DRAFT_PREFIX}${userId}` : '';
};

export const loadCandidateWizardDraft = async () => {
  const draftKey = await getDraftKey();

  if (!draftKey) {
    return null;
  }

  const rawDraft = await AsyncStorage.getItem(draftKey);

  if (!rawDraft) {
    return null;
  }

  try {
    const parsedDraft = JSON.parse(rawDraft);

    if (!parsedDraft || typeof parsedDraft !== 'object') {
      return null;
    }

    return parsedDraft as WizardDraftValues;
  } catch {
    return null;
  }
};

// The wizard keeps the whole form, so a save replaces the draft. Merging would
// carry fields of a previous candidate into the next one.
export const saveCandidateWizardDraft = async (values: WizardDraftValues) => {
  const draftKey = await getDraftKey();

  if (!draftKey) {
    return;
  }

  await AsyncStorage.setItem(draftKey, JSON.stringify(values));
};

export const clearCandidateWizardDraft = async () => {
  const draftKey = await getDraftKey();

  if (draftKey) {
    await AsyncStorage.removeItem(draftKey);
  }
};
