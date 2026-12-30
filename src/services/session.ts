import {
  clearAllCandidateWizardDrafts,
  purgeExpiredCandidateWizardDrafts,
} from './wizardDraft';
import {
  deleteSessionRecord,
  patchSessionRecord,
  readSessionRecord,
  writeSessionRecord,
} from './sessionStore';
import {unregisterOnSignOut} from './pushNotifications/pushRegistration';
import {endServerSession} from './serverLogout';
import {enqueueRevocation, flushPendingRevocations, redeemRevocation} from './revocationQueue';
import {setUnauthorizedHandler} from './unauthorizedRequest';

// The backend issues session tokens for 7 days and returns the exact expiry on
// sign-in. This fallback is used only when a response omits it. It must match
// TOKEN_TTL_MS in backend/routes/auth/tokens.js.
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const sessionListeners = new Set<() => void>();

export type UserRole = 'admin' | 'matchmaker' | 'user';
export type SessionUser = {
  id?: string;
  role: UserRole;
  phone: string;
  name?: string;
  email?: string;
};

// One failing listener must not stop the others from seeing the change.
const notifySessionChanged = () => {
  sessionListeners.forEach(listener => {
    try {
      listener();
    } catch {
      console.warn('[session] a session listener failed');
    }
  });
};

export const subscribeSessionChanges = (listener: () => void) => {
  sessionListeners.add(listener);

  return () => {
    sessionListeners.delete(listener);
  };
};

// Publish the login only after its complete record has been read back.
export const saveSession = async ({
  token,
  user,
  expiresAt,
  revocationCredential,
}: {
  token: string;
  revocationCredential?: string | null;
  user: {
    id?: string;
    _id?: string;
    role: UserRole;
    phone?: string;
    fullName?: string;
    email?: string;
  };
  expiresAt?: number;
}) => {
  const serverExpiry = Number(expiresAt);

  await writeSessionRecord({
    token,
    expiresAt: Number.isFinite(serverExpiry) && serverExpiry > Date.now()
      ? serverExpiry
      : Date.now() + SESSION_DURATION_MS,
    role: user.role,
    userId: user.id || user._id,
    phone: user.phone,
    name: user.fullName,
    email: user.email,
    revocationCredential: revocationCredential || undefined,
  });

  notifySessionChanged();
};

export type SignOutResult = {
  // false: the secure entry could not be removed now. The app is still signed
  // out in memory, and the removal is retried at the next start.
  credentialsRemoved: boolean;
  // false: some drafts could not be deleted now. They stay unreadable until
  // the deletion succeeds (see wizardDraft.ts).
  draftsRemoved: boolean;
};

// Explicit sign-out by the user. The local session is removed first, so the
// app is signed out without waiting for the network. The server work follows
// in the background:
// - a session with a revocation-only credential is ended by that credential.
//   The credential is stored before the local removal, so it is retried until
//   the server accepts it, even when the device is offline or the app closes.
// - a session from an older app version has no credential, so it is ended with
//   its token, which is still held in memory for this call only.
// The push registration is removed in the same background step. The function
// never throws: the result says what could not be removed locally.
export const clearSession = async (): Promise<SignOutResult> => {
  try {
    const record = await readSessionRecord();
    const sessionToken = record?.token ?? null;
    const credential = record?.revocationCredential ?? null;

    let kept = true;
    if (credential) {
      kept = await enqueueRevocation(credential, record?.expiresAt ?? 0);
      if (!kept) {
        // The credential could not be stored. One immediate attempt is made in
        // the background; if it fails, the session ends at its normal expiry.
        console.warn('[session] the sign-out could not be kept for a retry');
      }
    }

    const credentialsRemoved = await deleteSessionRecord();
    const draftsRemoved = await clearAllCandidateWizardDrafts().catch(() => false);

    if (!credentialsRemoved) {
      console.warn('[session] the secure session could not be removed yet');
    }

    void endSessionOnServer(sessionToken, credential, kept);

    return {credentialsRemoved, draftsRemoved};
  } finally {
    notifySessionChanged();
  }
};

// Server side of a sign-out. Runs after the local removal and never throws.
const endSessionOnServer = async (
  sessionToken: string | null,
  credential: string | null,
  credentialKept: boolean,
) => {
  try {
    await unregisterOnSignOut(sessionToken);

    if (credential) {
      if (credentialKept) {
        await flushPendingRevocations();
      } else if ((await redeemRevocation(credential)) === 'retry') {
        console.warn('[session] the server session could not be ended now');
      }
      return;
    }

    if (!(await endServerSession(sessionToken))) {
      console.warn('[session] the server session could not be ended now');
    }
  } catch {
    console.warn('[session] the server session could not be ended now');
  }
};

// The session ended without the user choosing it: the token expired, or the
// server rejected it. The credentials are removed, but the encrypted drafts
// are kept, so the same account can continue after signing in again. Drafts
// that passed their own retention period are removed.
export const endSession = async (): Promise<SignOutResult> => {
  try {
    const sessionToken = (await readSessionRecord())?.token ?? null;
    await unregisterOnSignOut(sessionToken);

    const credentialsRemoved = await deleteSessionRecord();
    await purgeExpiredCandidateWizardDrafts().catch(() => undefined);

    return {credentialsRemoved, draftsRemoved: true};
  } finally {
    notifySessionChanged();
  }
};

// A session the server refused (ended by sign-out elsewhere, a password change,
// or expiry) ends here. Drafts are kept, exactly as endSession keeps them.
setUnauthorizedHandler(() => {
  void endSession();
});

export const hasAcceptedCommitment = async () =>
  Boolean((await readSessionRecord())?.commitmentAcceptedAt);

export const saveCommitmentAccepted = async () => {
  await patchSessionRecord({commitmentAcceptedAt: String(Date.now())});
};

export const isSessionValid = async () => {
  const record = await readSessionRecord();

  if (!record?.expiresAt) {
    return false;
  }

  if (record.expiresAt <= Date.now()) {
    await endSession();
    return false;
  }

  return true;
};

export const getSessionRole = async (): Promise<UserRole | null> => {
  if (!(await isSessionValid())) {
    return null;
  }

  const role = (await readSessionRecord())?.role;

  if (role === 'admin' || role === 'matchmaker' || role === 'user') {
    return role;
  }

  return null;
};

export const getSessionUser = async (): Promise<SessionUser | null> => {
  const role = await getSessionRole();

  if (!role) {
    return null;
  }

  const record = await readSessionRecord();

  return {
    id: record?.userId,
    role,
    phone: record?.phone || '',
    name: record?.name,
    email: record?.email,
  };
};
