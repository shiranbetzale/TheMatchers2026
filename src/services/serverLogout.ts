import api from './api';

// Ends this session on the server, so the token stops working even if someone
// else has a copy. The request runs while the token is still in hand. It is
// not retried later: a device that signs out offline keeps no credential, so
// the server session ends at its normal 7-day expiry, and the server removes
// this session's push registrations when the request does arrive.

const LOGOUT_TIMEOUT_MS = 5000;

const isAlreadyEnded = (error: unknown) => {
  const status = (error as {response?: {status?: number}})?.response?.status;
  return status === 401 || status === 403;
};

// Returns true when the session is ended on the server, including when the
// server already refused the token (it was ended or expired before).
export const endServerSession = async (sessionToken: string | null): Promise<boolean> => {
  if (!sessionToken) {
    return true;
  }

  try {
    await api.post(
      '/api/auth/logout',
      {},
      {
        headers: {Authorization: `Bearer ${sessionToken}`},
        skipAuthToken: true,
        skipLoader: true,
        timeout: LOGOUT_TIMEOUT_MS,
      },
    );
    return true;
  } catch (error) {
    return isAlreadyEnded(error);
  }
};
