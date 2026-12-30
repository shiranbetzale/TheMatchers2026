import AsyncStorage from '@react-native-async-storage/async-storage';
import {API_TOKEN_KEY, clearApiAuthToken} from './api';

const SESSION_EXPIRES_AT_KEY = 'sessionExpiresAt';
const SESSION_ROLE_KEY = 'sessionRole';
const SESSION_PHONE_KEY = 'sessionPhone';
const SESSION_NAME_KEY = 'sessionName';
const SESSION_EMAIL_KEY = 'sessionEmail';
// Set once the candidate commitment is accepted. A new login clears it, so the
// commitment is shown once after each login, not on every wizard visit.
const COMMITMENT_ACCEPTED_KEY = 'candidateCommitmentAcceptedAt';
const SESSION_USER_ID_KEY = 'sessionUserId';
const SESSION_DURATION_DAYS = 30;
const SESSION_DURATION_MS = SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000;
const sessionListeners = new Set<() => void>();
const SESSION_KEYS = [
  SESSION_EXPIRES_AT_KEY,
  SESSION_ROLE_KEY,
  SESSION_PHONE_KEY,
  SESSION_NAME_KEY,
  SESSION_EMAIL_KEY,
  SESSION_USER_ID_KEY,
  COMMITMENT_ACCEPTED_KEY,
  API_TOKEN_KEY,
];

export type UserRole = 'admin' | 'matchmaker' | 'user';
export type SessionUser = {
  id?: string;
  role: UserRole;
  phone: string;
  name?: string;
  email?: string;
};

const notifySessionChanged = () => {
  sessionListeners.forEach(listener => listener());
};

export const subscribeSessionChanges = (listener: () => void) => {
  sessionListeners.add(listener);

  return () => {
    sessionListeners.delete(listener);
  };
};

export const saveSession = async (
  role: UserRole = 'user',
  user?: {id?: string; phone?: string; name?: string; email?: string},
) => {
  const expiresAt = Date.now() + SESSION_DURATION_MS;
  await AsyncStorage.setItem(SESSION_EXPIRES_AT_KEY, String(expiresAt));
  await AsyncStorage.setItem(SESSION_ROLE_KEY, role);
  await AsyncStorage.removeItem(COMMITMENT_ACCEPTED_KEY);

  await Promise.all([
    user?.id
      ? AsyncStorage.setItem(SESSION_USER_ID_KEY, user.id)
      : AsyncStorage.removeItem(SESSION_USER_ID_KEY),
    user?.phone
      ? AsyncStorage.setItem(SESSION_PHONE_KEY, user.phone)
      : AsyncStorage.removeItem(SESSION_PHONE_KEY),
    user?.name
      ? AsyncStorage.setItem(SESSION_NAME_KEY, user.name)
      : AsyncStorage.removeItem(SESSION_NAME_KEY),
    user?.email
      ? AsyncStorage.setItem(SESSION_EMAIL_KEY, user.email)
      : AsyncStorage.removeItem(SESSION_EMAIL_KEY),
  ]);

  notifySessionChanged();
};

export const clearSession = async () => {
  await Promise.all(
    SESSION_KEYS.map(key =>
      key === API_TOKEN_KEY ? clearApiAuthToken() : AsyncStorage.removeItem(key),
    ),
  );
  notifySessionChanged();
};

export const hasAcceptedCommitment = async () =>
  (await AsyncStorage.getItem(COMMITMENT_ACCEPTED_KEY)) !== null;

export const saveCommitmentAccepted = async () => {
  await AsyncStorage.setItem(COMMITMENT_ACCEPTED_KEY, String(Date.now()));
};

export const isSessionValid = async () => {
  const expiresAt = await AsyncStorage.getItem(SESSION_EXPIRES_AT_KEY);

  if (!expiresAt) {
    return false;
  }

  const expiresAtTime = Number(expiresAt);

  if (!Number.isFinite(expiresAtTime) || expiresAtTime <= Date.now()) {
    await clearSession();
    return false;
  }

  return true;
};

export const getSessionRole = async (): Promise<UserRole | null> => {
  if (!(await isSessionValid())) {
    return null;
  }

  const role = await AsyncStorage.getItem(SESSION_ROLE_KEY);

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

  const [id, phone, name, email] = await Promise.all([
    AsyncStorage.getItem(SESSION_USER_ID_KEY),
    AsyncStorage.getItem(SESSION_PHONE_KEY),
    AsyncStorage.getItem(SESSION_NAME_KEY),
    AsyncStorage.getItem(SESSION_EMAIL_KEY),
  ]);

  return {
    id: id || undefined,
    role,
    phone: phone || '',
    name: name || undefined,
    email: email || undefined,
  };
};
