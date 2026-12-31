import {AxiosError} from 'axios';
import {
  getFirebasePhoneErrorKey,
  getFirebasePhoneFallbackMessage,
  getVerificationErrorKey,
  showCandidateAuthError,
} from './Login.helpers';

describe('getVerificationErrorKey', () => {
  const axiosError = (status?: number, request = false) =>
    Object.assign(new Error('axios'), {
      ...(status ? {response: {status}} : {}),
      ...(request ? {request: {}} : {}),
    });

  it('reports a missing matchmaker and other server errors', () => {
    expect(getVerificationErrorKey(axiosError(404))).toBe('matchmakerNotFound');
    expect(getVerificationErrorKey(axiosError(500))).toBe('errorServer');
  });

  it('reports a request without response as a connection error', () => {
    expect(getVerificationErrorKey(axiosError(undefined, true))).toBe('errorNoResponse');
  });

  it('keeps actionable Firebase errors (quota, connection, expiry)', () => {
    expect(getVerificationErrorKey({code: 'auth/too-many-requests'})).toBe(
      'firebasePhoneAuthQuotaExceeded',
    );
    expect(getVerificationErrorKey({code: 'auth/network-request-failed'})).toBe(
      'noInternetConnection',
    );
  });

  it('turns developer-facing Firebase setup errors into a generic SMS message', () => {
    expect(getVerificationErrorKey({code: 'auth/app-not-authorized'})).toBe(
      'candidateSmsFailed',
    );
    expect(getVerificationErrorKey(new Error('boom'))).toBe('candidateSmsFailed');
  });
});

describe('getFirebasePhoneErrorKey', () => {
  it('maps auth/operation-not-allowed to firebasePhoneAuthNotEnabled', () => {
    expect(getFirebasePhoneErrorKey({code: 'auth/operation-not-allowed'})).toBe(
      'firebasePhoneAuthNotEnabled',
    );
  });

  it('maps app-credential related codes to firebasePhoneAuthSetupError', () => {
    expect(getFirebasePhoneErrorKey({code: 'auth/app-not-authorized'})).toBe(
      'firebasePhoneAuthSetupError',
    );
    expect(
      getFirebasePhoneErrorKey({code: 'auth/invalid-app-credential'}),
    ).toBe('firebasePhoneAuthSetupError');
    expect(
      getFirebasePhoneErrorKey({code: 'auth/missing-client-identifier'}),
    ).toBe('firebasePhoneAuthSetupError');
    expect(
      getFirebasePhoneErrorKey({code: 'auth/missing-app-credential'}),
    ).toBe('firebasePhoneAuthSetupError');
  });

  it('maps auth/invalid-phone-number to invalidPhone', () => {
    expect(getFirebasePhoneErrorKey({code: 'auth/invalid-phone-number'})).toBe(
      'invalidPhone',
    );
  });

  it('maps quota/too-many-requests codes to firebasePhoneAuthQuotaExceeded', () => {
    expect(getFirebasePhoneErrorKey({code: 'auth/too-many-requests'})).toBe(
      'firebasePhoneAuthQuotaExceeded',
    );
    expect(getFirebasePhoneErrorKey({code: 'auth/quota-exceeded'})).toBe(
      'firebasePhoneAuthQuotaExceeded',
    );
  });

  it('maps auth/network-request-failed to noInternetConnection', () => {
    expect(
      getFirebasePhoneErrorKey({code: 'auth/network-request-failed'}),
    ).toBe('noInternetConnection');
  });

  it('maps auth/invalid-verification-code to invalidCandidateCode', () => {
    expect(
      getFirebasePhoneErrorKey({code: 'auth/invalid-verification-code'}),
    ).toBe('invalidCandidateCode');
  });

  it('maps auth/session-expired to candidateCodeExpired', () => {
    expect(getFirebasePhoneErrorKey({code: 'auth/session-expired'})).toBe(
      'candidateCodeExpired',
    );
  });

  it('returns null for unrecognized codes', () => {
    expect(getFirebasePhoneErrorKey({code: 'auth/some-other-error'})).toBeNull();
  });

  it('returns null when there is no error info at all', () => {
    expect(getFirebasePhoneErrorKey(undefined)).toBeNull();
    expect(getFirebasePhoneErrorKey({})).toBeNull();
  });

  it('extracts the code from a bracketed message when no explicit code field exists', () => {
    expect(
      getFirebasePhoneErrorKey({
        message: 'com.google.firebase [auth/invalid-phone-number] bad number',
      }),
    ).toBe('invalidPhone');
  });

  it('falls back through nativeErrorCode and userInfo.code', () => {
    expect(
      getFirebasePhoneErrorKey({nativeErrorCode: 'auth/session-expired'}),
    ).toBe('candidateCodeExpired');
    expect(
      getFirebasePhoneErrorKey({
        userInfo: {code: 'auth/invalid-verification-code'},
      }),
    ).toBe('invalidCandidateCode');
  });
});

describe('getFirebasePhoneFallbackMessage', () => {
  it('strips a leading bracketed error code from the message', () => {
    expect(
      getFirebasePhoneFallbackMessage({
        message: '[auth/weird-error] Something went wrong',
      }),
    ).toBe('Something went wrong');
  });

  it('returns the trimmed message when there is no bracketed code', () => {
    expect(
      getFirebasePhoneFallbackMessage({message: '  plain failure  '}),
    ).toBe('plain failure');
  });

  it('returns empty string when there is no usable message', () => {
    expect(getFirebasePhoneFallbackMessage({})).toBe('');
    expect(getFirebasePhoneFallbackMessage(undefined)).toBe('');
  });

  it('falls back through _message, nativeErrorMessage and userInfo.message', () => {
    expect(
      getFirebasePhoneFallbackMessage({nativeErrorMessage: '[auth/x] native'}),
    ).toBe('native');
    expect(
      getFirebasePhoneFallbackMessage({userInfo: {message: '[auth/x] info'}}),
    ).toBe('info');
  });
});

describe('showCandidateAuthError', () => {
  const t = (key: string) => key;

  const makeAxiosError = (
    overrides: Partial<AxiosError<{message?: string}>>,
  ): AxiosError<{message?: string}> =>
    ({
      isAxiosError: true,
      name: 'AxiosError',
      message: 'error',
      toJSON: () => ({}),
      ...overrides,
    }) as AxiosError<{message?: string}>;

  it('shows the firebase-specific message for a candidate login attempt with a known firebase error', () => {
    const showMessage = jest.fn();
    const error = makeAxiosError({});
    const rawError = {code: 'auth/invalid-phone-number'};

    showCandidateAuthError(error, rawError, true, t, showMessage);

    expect(showMessage).toHaveBeenCalledWith({
      type: 'error',
      message: 'invalidPhone',
    });
  });

  it('shows invalidCredentials for a 401 on a non-candidate login attempt', () => {
    const showMessage = jest.fn();
    const error = makeAxiosError({response: {status: 401} as any});

    showCandidateAuthError(error, {}, false, t, showMessage);

    expect(showMessage).toHaveBeenCalledWith({
      type: 'error',
      message: 'invalidCredentials',
    });
  });

  it('shows matchmakerNotFound for a 404 on a candidate login attempt', () => {
    const showMessage = jest.fn();
    const error = makeAxiosError({response: {status: 404} as any});

    showCandidateAuthError(error, {}, true, t, showMessage);

    expect(showMessage).toHaveBeenCalledWith({
      type: 'error',
      message: 'matchmakerNotFound',
    });
  });

  it('shows a generic server error when there is a response but no special status', () => {
    const showMessage = jest.fn();
    const error = makeAxiosError({response: {status: 500} as any});

    showCandidateAuthError(error, {}, false, t, showMessage);

    expect(showMessage).toHaveBeenCalledWith({
      type: 'error',
      message: 'errorServer',
    });
  });

  it('shows firebasePhoneAuthServerPrecheckError for a candidate attempt with a response but no special status', () => {
    const showMessage = jest.fn();
    const error = makeAxiosError({response: {status: 500} as any});

    showCandidateAuthError(error, {}, true, t, showMessage);

    expect(showMessage).toHaveBeenCalledWith({
      type: 'error',
      message: 'firebasePhoneAuthServerPrecheckError',
    });
  });

  it('shows errorNoResponse when the request was made but no response was received', () => {
    const showMessage = jest.fn();
    const error = makeAxiosError({request: {}});

    showCandidateAuthError(error, {}, false, t, showMessage);

    expect(showMessage).toHaveBeenCalledWith({
      type: 'error',
      message: 'errorNoResponse',
    });
  });

  it('shows the raw firebase fallback message for candidate attempts with no response/request', () => {
    const showMessage = jest.fn();
    const error = makeAxiosError({});
    const rawError = {message: '[auth/unknown] custom failure text'};

    showCandidateAuthError(error, rawError, true, t, showMessage);

    expect(showMessage).toHaveBeenCalledWith({
      type: 'error',
      message: 'custom failure text',
    });
  });

  it('shows a generic error as the last resort', () => {
    const showMessage = jest.fn();
    const error = makeAxiosError({});

    showCandidateAuthError(error, {}, false, t, showMessage);

    expect(showMessage).toHaveBeenCalledWith({
      type: 'error',
      message: 'errorGeneric',
    });
  });
});
