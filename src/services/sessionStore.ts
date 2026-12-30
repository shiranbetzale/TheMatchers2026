import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';

import {migrateLegacyDrafts} from './draftStorage';
import {APP_ENV} from '../config/environment';

// The signed-in session (API token and account details) lives in one
// platform-backed secure store entry, not in AsyncStorage. The service name
// includes the environment, so QA and PROD credentials never share an entry.
//
// Plaintext values written by earlier app versions are migrated once and then
// deleted. If the secure store cannot hold the migrated session, it is still
// deleted: the user signs in again. Nothing falls back to plaintext storage.
//
// Writes are confirmed by reading the entry back. Two kinds of read problem are
// told apart:
// - A read that throws is a temporary failure (locked device, store busy). It
//   proves nothing about the stored data, so the entry is left alone and the
//   operation is refused or retried later.
// - A read that succeeds but returns something other than what was written, or
//   an entry that cannot be parsed, is confirmed corruption. The entry is
//   removed.
//
// A write that cannot be confirmed is rolled back to the previous session when
// that session is still valid, and removed otherwise. Before every write or
// removal, SESSION_UNCONFIRMED_KEY is set in AsyncStorage, and it is cleared
// only once the change is confirmed. If the app stops in between, or a
// rollback fails, the marker is still there at the next start, and the
// stored entry is then discarded instead of trusted.

export type SessionRecord = {
  token?: string;
  expiresAt?: number;
  role?: string;
  userId?: string;
  phone?: string;
  name?: string;
  email?: string;
  commitmentAcceptedAt?: string;
  // Revocation-only credential for this session (see revocationQueue.ts).
  revocationCredential?: string;
};

const SESSION_ACCOUNT = 'session';
const READ_ATTEMPTS = 2;

export const sessionServiceName = (): string => `thematchers.${APP_ENV}.session`;

const ACCESSIBILITY = Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY;

// Keys written by app versions before secure storage was introduced.
export const LEGACY_SESSION_KEYS = [
  'authToken',
  'sessionExpiresAt',
  'sessionRole',
  'sessionPhone',
  'sessionName',
  'sessionEmail',
  'sessionUserId',
  'candidateCommitmentAcceptedAt',
];

// Set before a secure write or removal, cleared once it is confirmed.
export const SESSION_UNCONFIRMED_KEY = 'secureSessionUnconfirmed';

const readString = (value: unknown) =>
  typeof value === 'string' && value.length > 0 ? value : undefined;

const sanitizeRecord = (value: unknown): SessionRecord | null => {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const raw = value as Record<string, unknown>;
  const expiresAt = Number(raw.expiresAt);

  return {
    token: readString(raw.token),
    expiresAt: Number.isFinite(expiresAt) ? expiresAt : undefined,
    role: readString(raw.role),
    userId: readString(raw.userId),
    phone: readString(raw.phone),
    name: readString(raw.name),
    email: readString(raw.email),
    commitmentAcceptedAt: readString(raw.commitmentAcceptedAt),
    revocationCredential: readString(raw.revocationCredential),
  };
};

type VaultState =
  | {kind: 'empty'}
  | {kind: 'corrupt'}
  | {kind: 'record'; record: SessionRecord};

const parseVault = (raw: string | null): VaultState => {
  if (raw === null) {
    return {kind: 'empty'};
  }

  try {
    const record = sanitizeRecord(JSON.parse(raw));

    return record && isComplete(record) ? {kind: 'record', record} : {kind: 'corrupt'};
  } catch {
    return {kind: 'corrupt'};
  }
};

const isComplete = (record: SessionRecord) =>
  Boolean(
    typeof record.token === 'string' && record.token.trim() &&
    typeof record.userId === 'string' && record.userId.trim() &&
    (record.role === 'user' || record.role === 'matchmaker' || record.role === 'admin') &&
    Number.isFinite(record.expiresAt),
  );

const isUsable = (record: SessionRecord) =>
  isComplete(record) && Boolean(record.expiresAt && record.expiresAt > Date.now());

// Throws when the store cannot be read. The caller must not treat that as an
// empty or corrupt entry.
const readRawEntry = async (): Promise<string | null> => {
  const entry = await Keychain.getGenericPassword({
    service: sessionServiceName(),
  });

  return entry ? entry.password : null;
};

const setRawEntry = async (raw: string) => {
  const stored = await Keychain.setGenericPassword(SESSION_ACCOUNT, raw, {
    service: sessionServiceName(),
    accessible: ACCESSIBILITY,
  });

  if (!stored) {
    throw new Error('secure_storage_unavailable');
  }
};

// A `false` result is ambiguous: it can mean that nothing was stored, or that
// the removal failed. The entry is checked, and only a removal that left an
// entry behind counts as a failure.
const removeRawEntry = async () => {
  const service = sessionServiceName();

  if (await Keychain.resetGenericPassword({service})) {
    return;
  }

  if (await Keychain.hasGenericPassword({service})) {
    throw new Error('secure_storage_remove_failed');
  }
};

type Confirmation = 'confirmed' | 'mismatch' | 'unreadable';

// 'unreadable' means every read attempt threw: the store could not be checked.
// 'mismatch' means the store answered with a different value.
const confirmRawEntry = async (raw: string): Promise<Confirmation> => {
  for (let attempt = 1; attempt <= READ_ATTEMPTS; attempt += 1) {
    try {
      return (await readRawEntry()) === raw ? 'confirmed' : 'mismatch';
    } catch {
      // Retried, then reported as unreadable.
    }
  }

  return 'unreadable';
};

const markUnconfirmed = () => AsyncStorage.setItem(SESSION_UNCONFIRMED_KEY, '1');

const clearUnconfirmedMarker = () => AsyncStorage.removeItem(SESSION_UNCONFIRMED_KEY);

// Puts back the session that was stored before a failed write, when it is
// still valid. Otherwise the entry is removed, so no unconfirmed session stays.
// Returns what is stored after the attempt.
const restorePrevious = async (previousRaw: string | null): Promise<SessionRecord | null> => {
  const previous = parseVault(previousRaw);

  if (previousRaw !== null && previous.kind === 'record' && isUsable(previous.record)) {
    try {
      await setRawEntry(previousRaw);

      if ((await confirmRawEntry(previousRaw)) === 'confirmed') {
        await clearUnconfirmedMarker();
        return previous.record;
      }
    } catch {
      // Fall through to removal.
    }
  }

  try {
    await removeRawEntry();
    await clearUnconfirmedMarker();
  } catch {
    // The marker stays when removal fails: the next start discards the entry.
  }

  return null;
};

// Thrown after the store was changed and the change could not be confirmed.
// `restored` is what the store holds now.
const writeFailure = (restored: SessionRecord | null) =>
  Object.assign(new Error('secure_storage_verify_failed'), {restored});

const isWriteFailure = (error: unknown): error is Error & {restored: SessionRecord | null} =>
  error instanceof Error && 'restored' in error;

const writeVault = async (record: SessionRecord, previous: SessionRecord | null) => {
  // A read that throws stops the write here, so a session that cannot be seen
  // is never overwritten.
  const storedRaw = await readRawEntry();
  // Only a previously initialized, confirmed session is a rollback target.
  // A failed deletion can leave an untrusted record in the native store.
  const previousRaw =
    storedRaw && previous && !(await AsyncStorage.getItem(SESSION_UNCONFIRMED_KEY))
      ? JSON.stringify(previous)
      : null;

  await markUnconfirmed();

  const raw = JSON.stringify(record);
  let confirmed = false;

  try {
    await setRawEntry(raw);
    confirmed = (await confirmRawEntry(raw)) === 'confirmed';
  } catch {
    confirmed = false;
  }

  if (confirmed) {
    try {
      await clearUnconfirmedMarker();
    } catch {
      throw writeFailure(await restorePrevious(previousRaw));
    }

    return;
  }

  throw writeFailure(await restorePrevious(previousRaw));
};

const readLegacySession = async (): Promise<SessionRecord | null> => {
  const values = await AsyncStorage.getMany(LEGACY_SESSION_KEYS);

  const hasAny = Object.values(values).some(value => value !== null);

  if (!hasAny) {
    return null;
  }

  return {
    token: readString(values.authToken),
    expiresAt: Number(values.sessionExpiresAt) || undefined,
    role: readString(values.sessionRole),
    userId: readString(values.sessionUserId),
    phone: readString(values.sessionPhone),
    name: readString(values.sessionName),
    email: readString(values.sessionEmail),
    commitmentAcceptedAt: readString(values.candidateCommitmentAcceptedAt),
  };
};

// Keychain items survive an app uninstall on iOS, but AsyncStorage does not.
// The marker lives in AsyncStorage: a secure session found without it comes
// from an earlier install, and is removed.
export const INSTALL_MARKER_KEY = 'secureStoreInstalled';

// Runs before the first read. Legacy plaintext keys are always removed once
// seen, even when the secure store refuses the migrated session. If the secure
// store cannot be read at all, the error propagates, nothing is cached, and the
// legacy values stay for the next attempt.
const restoreSession = async (): Promise<SessionRecord | null> => {
  // An earlier write or removal was not confirmed, so the stored entry is not
  // trusted. Removal runs first; if it fails, nothing is cached and it is
  // retried on the next read.
  if (await AsyncStorage.getItem(SESSION_UNCONFIRMED_KEY)) {
    await removeRawEntry();
    await AsyncStorage.removeMany(LEGACY_SESSION_KEYS);
    await clearUnconfirmedMarker();
    await AsyncStorage.setItem(INSTALL_MARKER_KEY, '1');

    return null;
  }

  const state = parseVault(await readRawEntry());
  let stored = state.kind === 'record' ? state.record : null;

  if (state.kind === 'corrupt') {
    // Confirmed corruption: the entry cannot be parsed.
    await removeRawEntry();
  }

  const legacy = await readLegacySession();
  const installMarker = await AsyncStorage.getItem(INSTALL_MARKER_KEY);

  if (!installMarker && stored) {
    await removeRawEntry();
    stored = null;
  }

  await AsyncStorage.setItem(INSTALL_MARKER_KEY, '1');

  if (legacy) {
    if (!stored && isUsable(legacy)) {
      try {
        await writeVault(legacy, null);
        stored = legacy;
      } catch {
        stored = null;
      }
    }

    await AsyncStorage.removeMany(LEGACY_SESSION_KEYS);
  }

  return stored;
};

const loadAndMigrate = async (login?: SessionRecord) => {
  let record: SessionRecord | null = null;
  try {
    record = await restoreSession();
    return record;
  } finally {
    const owner = record && isUsable(record) ? record : login;
    await migrateLegacyDrafts(owner?.userId);
  }
};

// In-memory copy of the stored session. `undefined` means not loaded yet.
let cache: SessionRecord | null | undefined;
// Serialize cold starts, login, commitment updates and logout. A rollback
// must never restore an entry from a different, overlapping operation.
let pending = Promise.resolve();
const serialize = <T>(operation: () => Promise<T>): Promise<T> => {
  const result = pending.then(operation);
  pending = result.then(() => undefined, () => undefined);
  return result;
};

const initialize = async (login?: SessionRecord) => {
  if (cache === undefined) {
    cache = await loadAndMigrate(login);
  }
  return cache;
};

export const readSessionRecord = () => serialize(() => initialize()).catch(() => null);

const persist = async (record: SessionRecord) => {
  try {
    await writeVault(record, cache ?? null);
    cache = record;
  } catch (error) {
    // After a failed write, memory follows what the store holds. Before the
    // store was touched, memory is unchanged.
    if (isWriteFailure(error)) {
      cache = error.restored;
    }

    throw error;
  }
};

export const writeSessionRecord = (record: SessionRecord) =>
  serialize(async () => {
    if (!isUsable(record)) {
      throw new Error('invalid_session');
    }
    await initialize(record);
    await persist(record);
  });

// Removes the secure entry and the legacy plaintext keys. Memory is cleared
// first, so the app is signed out even when a removal fails. Never throws.
// Returns false when a removal failed: the marker then stays, and the entry is
// removed again at the next start.
export const deleteSessionRecord = () => serialize(async (): Promise<boolean> => {
  cache = null;

  try {
    await markUnconfirmed();
  } catch {
    // The removal is still attempted.
  }

  let removed = true;

  try {
    await removeRawEntry();
  } catch {
    removed = false;
  }

  try {
    await AsyncStorage.removeMany(LEGACY_SESSION_KEYS);
  } catch {
    removed = false;
  }

  if (removed) {
    try {
      await clearUnconfirmedMarker();
    } catch {
      // Harmless: the next start removes the entry again.
    }
  }

  return removed;
});

export const patchSessionRecord = (patch: Pick<SessionRecord, 'commitmentAcceptedAt'>) =>
  serialize(async () => {
    const current = await initialize();
    if (!current || !isUsable(current)) {
      throw new Error('invalid_session');
    }
    await persist({...current, commitmentAcceptedAt: patch.commitmentAcceptedAt});
  });

// Used by tests and by sign-out, to forget what is held in memory.
export const resetSessionCache = () => {
  cache = undefined;
};
