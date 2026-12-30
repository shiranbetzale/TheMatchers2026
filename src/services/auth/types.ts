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
};

export type CandidateVerifyResponse = {
  user: {
    id: string;
    phone: string;
    role: 'user';
    matchmakerPhone: string;
  };
  token: string;
  nextScreen: 'ChildrenScreen';
};

export type CandidateCodeArgs = {
  phone: string;
  matchmakerPhone: string;
  code: string;
};
