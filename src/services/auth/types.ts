export type LoginResponse = {
  token: string;
  user: {
    id?: string;
    _id?: string;
    fullName: string;
    phone: string;
    email?: string;
    role: 'admin' | 'matchmaker' | 'user';
  };
  // Epoch milliseconds, from the same moment the backend signed the token.
  expiresAt?: number;
  // Revocation-only credential for an offline sign-out. Absent from older servers.
  revocationCredential?: string | null;
};

export type CandidateVerifyResponse = {
  user: {
    id: string;
    phone: string;
    role: 'user';
    matchmakerPhone: string;
  };
  token: string;
  expiresAt?: number;
  revocationCredential?: string | null;
  nextScreen: 'ChildrenScreen';
};

export type CandidateCodeArgs = {
  phone: string;
  matchmakerPhone: string;
  code: string;
};
