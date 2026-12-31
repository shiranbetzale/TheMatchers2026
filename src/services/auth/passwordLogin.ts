import api from '../api';
import {saveSession} from '../session';
import {AUTH_REQUEST_TIMEOUT_MS, isE2EMatchmaker} from './constants';
import {LoginResponse} from './types';

const finishLogin = async (
  user: LoginResponse['user'],
  token: string,
  expiresAt?: number,
  revocationCredential?: string | null,
) => {
  await saveSession({token, user, expiresAt, revocationCredential});

  return user;
};

export async function loginWithPassword(phone: string, password: string) {
  if (__DEV__ && isE2EMatchmaker(phone, password)) {
    const user: LoginResponse['user'] = {
      id: 'e2e-matchmaker',
      fullName: 'E2E Matchmaker',
      phone,
      email: 'e2e-matchmaker@example.invalid',
      role: 'matchmaker',
    };

    return finishLogin(user, 'e2e-debug-token');
  }

  const response = await api.post<LoginResponse>(
    '/auth/login',
    {
      phone,
      password,
    },
    {
      skipAuthToken: true,
      timeout: AUTH_REQUEST_TIMEOUT_MS,
    },
  );

  return finishLogin(
    response.data.user,
    response.data.token,
    response.data.expiresAt,
    response.data.revocationCredential,
  );
}
