import {act, renderHook} from '@testing-library/react-native';
import {useCandidateVerification} from './useCandidateVerification';
import {useLoginState} from './useLoginState';
import {verifyCandidateCode} from '../../services/auth';
import {saveSession} from '../../services/session';

const mockDispatch = jest.fn();
const mockNavigate = jest.fn();

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({dispatch: mockDispatch, navigate: mockNavigate}),
}));

jest.mock('../../utils/LanguageProvider', () => ({
  useLanguage: () => ({t: (key: string) => key}),
}));

jest.mock('../../utils/MessageProvider', () => ({
  useMessage: () => ({showMessage: jest.fn(), hideMessage: jest.fn()}),
}));

jest.mock('../../services/auth', () => ({
  sendCandidateCode: jest.fn(),
  verifyCandidateCode: jest.fn(),
}));

jest.mock('../../services/session', () => ({
  saveSession: jest.fn(() => Promise.resolve()),
}));

jest.mock('../../services/pushNotifications', () => ({
  registerForPushNotifications: jest.fn(),
}));

jest.mock('../../services/api.loader', () => ({
  startLoading: jest.fn(),
  stopLoading: jest.fn(),
}));

// Builds the screen state the verification hook reads, as the login screen does.
const setup = async () => {
  const state = {
    navigation: {dispatch: mockDispatch, navigate: mockNavigate},
    isSubmitting: false,
    setIsSubmitting: jest.fn(),
    setMobile: jest.fn(),
    setPassword: jest.fn(),
    setMatchmakerCode: jest.fn(),
    candidateCode: '123456',
    setCandidateCode: jest.fn(),
    setCandidateCodeModalVisible: jest.fn(),
    pendingCandidatePhone: '0501234567',
    pendingMatchmakerPhone: '0507654321',
    setCandidateSendErrorKey: jest.fn(),
    resendCooldown: 0,
    setResendCooldown: jest.fn(),
    candidateConfirmation: {confirm: jest.fn()},
    setCandidateConfirmation: jest.fn(),
  };
  const hook = await renderHook(() =>
    useCandidateVerification(state as unknown as ReturnType<typeof useLoginState>),
  );
  return hook;
};

describe('candidate OTP verification', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (verifyCandidateCode as jest.Mock).mockResolvedValue({user: {id: 'candidate-1'}});
  });

  it('lands the candidate on My Candidates, not on the Wizard', async () => {
    const hook = await setup();

    await act(async () => {
      await hook.result.current.handleVerifyCandidateCode();
    });

    expect(mockDispatch).toHaveBeenCalledTimes(1);
    expect(mockDispatch).toHaveBeenCalledWith({
      type: 'RESET',
      payload: {index: 0, routes: [{name: 'ChildrenScreen'}]},
    });
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('saves only the candidate account; the matchmaker link comes from the verified token', async () => {
    const hook = await setup();

    await act(async () => {
      await hook.result.current.handleVerifyCandidateCode();
    });

    expect(saveSession).toHaveBeenCalledWith('user', {
      id: 'candidate-1',
      phone: '0501234567',
    });
  });
});
