export const AUTH_REQUEST_TIMEOUT_MS = 60000;

export const E2E_MATCHMAKER_PHONE = '0500000001';
export const E2E_MATCHMAKER_PASSWORD = 'e2e-matchmaker';

export const isE2EMatchmaker = (phone: string, password: string) =>
  __DEV__ &&
  phone === E2E_MATCHMAKER_PHONE &&
  password === E2E_MATCHMAKER_PASSWORD;
