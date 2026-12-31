export const AUTH_REQUEST_TIMEOUT_MS = 60000;

export const isE2EMatchmaker = (phone: string, password: string) =>
  __DEV__ && phone === '0500000001' && password === 'e2e-matchmaker';
