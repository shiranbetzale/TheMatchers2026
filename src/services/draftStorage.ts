import AsyncStorage from '@react-native-async-storage/async-storage';

import {APP_ENV} from '../config/environment';
import {
  buildDraftAssociatedData,
  draftOwnerLabel,
  encryptDraftPayload,
  type DraftCiphertext,
} from './draftCrypto';

export type WizardDraftValues = Record<string, string>;

// A draft written before a profile exists is scoped "new". Later drafts for an
// existing profile can use that profile's id as the scope.
export const NEW_CANDIDATE_SCOPE = 'new';

export const ENVELOPE_VERSION = 1;
// Encrypted entries: secureDraft:v1:<env>:<owner label>:<scope>
export const draftPrefix = () => `secureDraft:v1:${APP_ENV}:`;
// Plaintext entries written by earlier app versions: candidateWizardDraft:<user id>
export const LEGACY_PREFIX = 'candidateWizardDraft:';
// Set while a sign-out has not yet deleted every draft. Until the deletion
// succeeds, no draft is read or written, whichever account is signed in.
export const PURGE_PENDING_KEY = 'candidateWizardDraftPurgePending';

export type Envelope = DraftCiphertext & {v: number; s: number};

export type Owner = {userId: string; label: string};

export const storageKey = (label: string, scope: string) =>
  `${draftPrefix()}${label}:${scope}`;

export const parseObject = (raw: string): WizardDraftValues | null => {
  try {
    const parsed = JSON.parse(raw);

    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as WizardDraftValues)
      : null;
  } catch {
    return null;
  }
};

export const writeDraft = async (owner: Owner, scope: string, values: WizardDraftValues) => {
  const savedAt = Date.now();
  const sealed = await encryptDraftPayload(
    JSON.stringify(values),
    buildDraftAssociatedData(owner.label, scope, savedAt),
  );
  const envelope: Envelope = {v: ENVELOPE_VERSION, s: savedAt, ...sealed};

  await AsyncStorage.setItem(
    storageKey(owner.label, scope),
    JSON.stringify(envelope),
  );
};

// Run before publishing a restored session. A failed encryption must never
// leave a readable copy, or replace a newer encrypted draft on a retry.
export const migrateLegacyDrafts = async (userId?: string) => {
  const keys = (await AsyncStorage.getAllKeys()).filter(key =>
    key.startsWith(LEGACY_PREFIX),
  );
  if (!keys.length) {
    return;
  }

  try {
    const ownedKey = LEGACY_PREFIX + userId;
    if (userId && keys.includes(ownedKey) && !(await AsyncStorage.getItem(PURGE_PENDING_KEY))) {
      const raw = await AsyncStorage.getItem(ownedKey);
      const values = raw && parseObject(raw);
      if (values) {
        const label = await draftOwnerLabel(userId);
        if (!(await AsyncStorage.getItem(storageKey(label, NEW_CANDIDATE_SCOPE)))) {
          await writeDraft({userId, label}, NEW_CANDIDATE_SCOPE, values);
        }
      }
    }
  } catch {
    console.warn('[drafts] legacy draft could not be encrypted');
  } finally {
    try {
      await AsyncStorage.removeMany(keys);
    } catch {
      // A batch can fail partway. Retry remaining entries individually below.
    }
    const remaining = (await AsyncStorage.getAllKeys()).filter(key =>
      key.startsWith(LEGACY_PREFIX),
    );
    await Promise.all(remaining.map(key => AsyncStorage.removeItem(key)));
  }
};
