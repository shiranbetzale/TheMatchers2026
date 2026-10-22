export const AUTH_REQUEST_TIMEOUT_MS = 60000;

export const E2E_MATCHMAKER_PHONE = '0500000001';
export const E2E_MATCHMAKER_PASSWORD = 'e2e-matchmaker';
export const E2E_CANDIDATE_PHONE = '0500000002';
export const E2E_CANDIDATE_CODE = '123456';
export const STORE_REVIEW_MATCHMAKER_PHONE = '0500000099';
export const STORE_REVIEW_MATCHMAKER_PASSWORD = '123456';
export const STORE_REVIEW_CANDIDATE_PHONE = STORE_REVIEW_MATCHMAKER_PHONE;
export const STORE_REVIEW_CANDIDATE_CODE = STORE_REVIEW_MATCHMAKER_PASSWORD;

export const isE2EMatchmaker = (phone: string, password: string) =>
  __DEV__ &&
  phone === E2E_MATCHMAKER_PHONE &&
  password === E2E_MATCHMAKER_PASSWORD;

export const isE2ECandidate = (phone: string, matchmakerPhone: string) =>
  __DEV__ &&
  phone === E2E_CANDIDATE_PHONE &&
  matchmakerPhone === E2E_MATCHMAKER_PHONE;

export const isStoreReviewCandidate = (phone: string, matchmakerPhone: string) =>
  phone === STORE_REVIEW_CANDIDATE_PHONE &&
  matchmakerPhone === STORE_REVIEW_MATCHMAKER_PHONE;
