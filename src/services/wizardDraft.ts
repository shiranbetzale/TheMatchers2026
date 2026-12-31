import AsyncStorage from '@react-native-async-storage/async-storage';
import {buildDraftAssociatedData, decryptDraftPayload, draftOwnerLabel} from './draftCrypto';
import {
  ENVELOPE_VERSION,
  LEGACY_PREFIX,
  NEW_CANDIDATE_SCOPE,
  PURGE_PENDING_KEY,
  draftPrefix,
  parseObject,
  storageKey,
  writeDraft,
  type Envelope,
  type Owner,
  type WizardDraftValues,
} from './draftStorage';
import {readSessionRecord} from './sessionStore';

export {NEW_CANDIDATE_SCOPE, type WizardDraftValues} from './draftStorage';

// Retention policy for saved candidate drafts. A draft expires this long after
// it was last saved, and expired drafts are deleted the next time any draft is
// read. Signing out deletes every draft at once. Documented in
// docs/security-logging-and-storage.md; change it there too.
export const WIZARD_DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// Tolerated clock skew for a saved-at time that is slightly in the future.
const CLOCK_SKEW_MS = 5 * 60 * 1000;

const sanitizeScope = (profileId?: string) => {
  const scope = String(profileId || '').replace(/[^a-zA-Z0-9_-]/g, '');

  return scope || NEW_CANDIDATE_SCOPE;
};

const parseEnvelope = (raw: string): Envelope | null => {
  try {
    const parsed = JSON.parse(raw);

    if (
      parsed?.v === ENVELOPE_VERSION &&
      typeof parsed.s === 'number' &&
      typeof parsed.n === 'string' &&
      typeof parsed.c === 'string'
    ) {
      return parsed as Envelope;
    }
  } catch {
    // Handled below: an unreadable entry is removed.
  }

  return null;
};

const isExpired = (savedAt: number, now = Date.now()) =>
  savedAt > now + CLOCK_SKEW_MS || now - savedAt > WIZARD_DRAFT_TTL_MS;

// The signed-in account, when its session is still valid. Drafts belong to
// that account only.
const currentOwner = async (): Promise<Owner | null> => {
  const record = await readSessionRecord();

  if (!record?.userId || !record.expiresAt || record.expiresAt <= Date.now()) {
    return null;
  }

  // Leftover drafts of an earlier sign-out are deleted before anything else.
  // If that fails again, the drafts stay unreadable.
  if (
    (await AsyncStorage.getItem(PURGE_PENDING_KEY)) &&
    !(await clearAllCandidateWizardDrafts())
  ) {
    return null;
  }

  return {userId: record.userId, label: await draftOwnerLabel(record.userId)};
};

// Removes every encrypted draft past its retention period, for all accounts
// on this device. Unreadable entries are removed too.
export const purgeExpiredCandidateWizardDrafts = async () => {
  const keys = (await AsyncStorage.getAllKeys()).filter(key =>
    key.startsWith(draftPrefix()),
  );
  const now = Date.now();

  for (const key of keys) {
    const raw = await AsyncStorage.getItem(key);
    const envelope = raw ? parseEnvelope(raw) : null;

    if (!envelope || isExpired(envelope.s, now)) {
      await AsyncStorage.removeItem(key);
    }
  }
};

export const loadCandidateWizardDraft = async (
  profileId?: string,
): Promise<WizardDraftValues | null> => {
  try {
    // Expired drafts are removed even when no session is active.
    await purgeExpiredCandidateWizardDrafts();

    const owner = await currentOwner();

    if (!owner) {
      return null;
    }

    const scope = sanitizeScope(profileId);
    const key = storageKey(owner.label, scope);
    const raw = await AsyncStorage.getItem(key);

    if (!raw) {
      return null;
    }

    const envelope = parseEnvelope(raw);

    if (!envelope || isExpired(envelope.s)) {
      await AsyncStorage.removeItem(key);
      return null;
    }

    const plaintext = await decryptDraftPayload(
      envelope,
      buildDraftAssociatedData(owner.label, scope, envelope.s),
    );
    const values = plaintext ? parseObject(plaintext) : null;

    if (!values) {
      await AsyncStorage.removeItem(key);
      return null;
    }

    return values;
  } catch {
    return null;
  }
};

// The wizard keeps the whole form, so a save replaces the draft. Merging would
// carry fields of a previous candidate into the next one.
export const saveCandidateWizardDraft = async (
  values: WizardDraftValues,
  profileId?: string,
) => {
  const owner = await currentOwner();

  if (!owner) {
    return;
  }

  await writeDraft(owner, sanitizeScope(profileId), values);
};

export const clearCandidateWizardDraft = async (profileId?: string) => {
  const owner = await currentOwner();

  if (owner) {
    await AsyncStorage.removeItem(storageKey(owner.label, sanitizeScope(profileId)));
  }
};

// Sign-out and expiry: removes every draft on this device, encrypted or legacy.
// Returns false, and never throws, when the deletion could not be confirmed.
// The pending marker then stays, and the drafts are unreadable until a later
// attempt succeeds.
export const clearAllCandidateWizardDrafts = async (): Promise<boolean> => {
  try {
    await AsyncStorage.setItem(PURGE_PENDING_KEY, '1');

    const keys = (await AsyncStorage.getAllKeys()).filter(
      key => key.startsWith(draftPrefix()) || key.startsWith(LEGACY_PREFIX),
    );

    if (keys.length) {
      await AsyncStorage.removeMany(keys);
    }

    const remaining = (await AsyncStorage.getAllKeys()).filter(
      key => key.startsWith(draftPrefix()) || key.startsWith(LEGACY_PREFIX),
    );

    if (remaining.length) {
      return false;
    }

    await AsyncStorage.removeItem(PURGE_PENDING_KEY);

    return true;
  } catch {
    return false;
  }
};
