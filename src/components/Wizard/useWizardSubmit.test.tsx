import {act, renderHook} from '@testing-library/react-native';
import {useWizardSubmit} from './useWizardSubmit';
import {getWizardValuesFromProfile} from './Wizard.helpers';
import api from '../../services/api';
import {clearSession, endSession, getSessionRole} from '../../services/session';
import {clearCandidateWizardDraft} from '../../services/wizardDraft';

const mockDispatch = jest.fn();
const mockNavigate = jest.fn();
const mockShowMessage = jest.fn();

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({dispatch: mockDispatch, navigate: mockNavigate}),
}));

jest.mock('../../utils/LanguageProvider', () => ({
  useLanguage: () => ({t: (key: string) => key}),
}));

jest.mock('../../utils/MessageProvider', () => ({
  useMessage: () => ({showMessage: mockShowMessage, hideMessage: jest.fn()}),
}));

jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {post: jest.fn(), put: jest.fn()},
}));

jest.mock('../../services/session', () => ({
  clearSession: jest.fn(() => Promise.resolve()),
  endSession: jest.fn(() => Promise.resolve()),
  getSessionRole: jest.fn(() => Promise.resolve('user')),
}));

jest.mock('../../services/wizardDraft', () => ({
  clearCandidateWizardDraft: jest.fn(() => Promise.resolve()),
}));

jest.mock('../../services/uploads', () => ({
  getImageUploadErrorKey: jest.fn(() => 'errorServer'),
  uploadProfileImages: jest.fn(),
}));

const mockPost = api.post as jest.Mock;

// An axios-style rejection, as the API client reports a failed request.
const apiError = (status: number, data: Record<string, unknown> = {}) =>
  Object.assign(new Error(`Request failed with status ${status}`), {
    response: {status, data},
  });

const baseValues = {
  fullName: 'שרה כהן',
  phone: '0501234567',
  gender: 'female',
};

const setup = async (overrides: Record<string, unknown> = {}) => {
  const setSubmitErrorKey = jest.fn();
  const setWizardStep = jest.fn();
  const setIsSubmitting = jest.fn();

  const hook = await renderHook(() =>
    useWizardSubmit({
      formValues: baseValues,
      isEditMode: false,
      shouldRestoreToAvailable: false,
      isMultipleRegistration: false,
      needsCandidatePermission: false,
      hasCandidatePermission: false,
      resolveEditProfileIdForSave: async () => '',
      isSubmitting: false,
      setIsSubmitting,
      setSubmitErrorKey,
      setWizardStep,
      resetForAnotherCandidate: jest.fn(),
      ...overrides,
    }),
  );

  return {hook, setSubmitErrorKey, setWizardStep, setIsSubmitting};
};

const submit = async (hook: {
  result: {current: {finishWizard: () => Promise<void>}};
}) => {
  await act(async () => {
    await hook.result.current.finishWizard();
  });
};

describe('useWizardSubmit session failures', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getSessionRole as jest.Mock).mockResolvedValue('user');
  });

  test('a 503 keeps the session and the draft, and shows a temporary error', async () => {
    mockPost.mockRejectedValueOnce(apiError(503, {error: 'temporarily_unavailable'}));
    const {hook} = await setup();

    await submit(hook);

    expect(endSession).not.toHaveBeenCalled();
    expect(clearSession).not.toHaveBeenCalled();
    expect(clearCandidateWizardDraft).not.toHaveBeenCalled();
    expect(mockDispatch).not.toHaveBeenCalled();
    expect(mockShowMessage).toHaveBeenCalledWith(
      expect.objectContaining({message: 'temporarilyUnavailable'}),
    );
  });

  test('a 401 ends the session but keeps the encrypted draft for re-authentication', async () => {
    mockPost.mockRejectedValueOnce(apiError(401, {error: 'invalid_credentials'}));
    const {hook} = await setup();

    await submit(hook);

    expect(endSession).toHaveBeenCalledTimes(1);
    expect(clearSession).not.toHaveBeenCalled();
    expect(clearCandidateWizardDraft).not.toHaveBeenCalled();
  });

  test('a 401 ends the session and returns to Login without creating anything', async () => {
    mockPost.mockRejectedValueOnce(apiError(401, {error: 'unauthorized'}));
    const {hook} = await setup();

    await submit(hook);

    expect(endSession).toHaveBeenCalledTimes(1);
    expect(mockShowMessage).toHaveBeenCalledWith(
      expect.objectContaining({message: 'sessionReauthRequired'}),
    );
    expect(mockShowMessage).toHaveBeenCalledWith(
      expect.objectContaining({type: 'error', message: 'sessionReauthRequired'}),
    );
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({type: 'RESET'}),
    );
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(clearCandidateWizardDraft).not.toHaveBeenCalled();
  });

  test('matchmaker_link_required clears the session even though the status is 403', async () => {
    mockPost.mockRejectedValueOnce(
      apiError(403, {error: 'matchmaker_link_required'}),
    );
    const {hook} = await setup();

    await submit(hook);

    expect(endSession).toHaveBeenCalledTimes(1);
    expect(mockShowMessage).toHaveBeenCalledWith(
      expect.objectContaining({message: 'sessionReauthRequired'}),
    );
    expect(mockShowMessage).not.toHaveBeenCalledWith(
      expect.objectContaining({message: 'errorProfileCreateDenied'}),
    );
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({type: 'RESET'}),
    );
  });

  test('an ordinary 403 is reported as a denied create and keeps the session', async () => {
    mockPost.mockRejectedValueOnce(apiError(403, {error: 'forbidden'}));
    const {hook} = await setup();

    await submit(hook);

    expect(endSession).not.toHaveBeenCalled();
    expect(mockShowMessage).toHaveBeenCalledWith(
      expect.objectContaining({message: 'errorProfileCreateDenied'}),
    );
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  test('a 500 shows the app text, not the server message', async () => {
    mockPost.mockRejectedValueOnce(
      apiError(500, {
        error: 'server_error',
        message: 'An unexpected server error occurred. Please try again.',
        requestId: 'req-1',
      }),
    );
    const {hook} = await setup();

    await submit(hook);

    expect(mockShowMessage).toHaveBeenCalledWith(
      expect.objectContaining({type: 'error', message: 'errorServer'}),
    );
    expect(mockShowMessage).not.toHaveBeenCalledWith(
      expect.objectContaining({message: expect.stringMatching(/unexpected server error/)}),
    );
    expect(endSession).not.toHaveBeenCalled();
  });

  test('partner_sync_required is reported without ending the session', async () => {
    mockPost.mockRejectedValueOnce(
      apiError(409, {error: 'partner_sync_required'}),
    );
    const {hook} = await setup();

    await submit(hook);

    expect(endSession).not.toHaveBeenCalled();
    expect(mockShowMessage).toHaveBeenCalledWith(
      expect.objectContaining({message: 'partnerSyncRequired'}),
    );
    expect(mockShowMessage).not.toHaveBeenCalledWith(
      expect.objectContaining({message: 'candidateAlreadyExists'}),
    );
  });

  test('partner_forbidden is reported without ending the session', async () => {
    mockPost.mockRejectedValueOnce(apiError(403, {error: 'partner_forbidden'}));
    const {hook} = await setup();

    await submit(hook);

    expect(endSession).not.toHaveBeenCalled();
    expect(mockShowMessage).toHaveBeenCalledWith(
      expect.objectContaining({message: 'partnerForbidden'}),
    );
  });

  test.each([
    ['partner_already_linked', 'partnerAlreadyLinked'],
    ['profile_changed', 'profileChanged'],
    ['candidate_already_exists', 'candidateAlreadyExists'],
    ['other', 'saveChangesError'],
  ])('editing keeps the selected partner and reports %s', async (error, key) => {
    (api.put as jest.Mock).mockRejectedValueOnce(apiError(409, {error}));
    const values = {
      ...baseValues,
      partnerName: 'דוד',
      partnerProfileId: 'existing-partner',
      isEngaged: 'true',
    };
    const {hook} = await setup({
      isEditMode: true,
      editBaseline: {values},
      formValues: {...values, isEngaged: 'false', isMarried: 'true'},
      resolveEditProfileIdForSave: async () => 'current',
    });

    await submit(hook);

    expect(api.put).toHaveBeenCalledWith(
      '/api/profiles/current',
      expect.objectContaining({
        relationshipStatus: 'married',
        partnerProfileId: 'existing-partner',
        partnerOutsideApp: false,
      }),
    );
    expect(mockShowMessage).toHaveBeenCalledWith(
      expect.objectContaining({message: key}),
    );
    expect(mockShowMessage).toHaveBeenCalledWith({type: 'error', message: key});
  });

  test('restoration submits the selected status for only the opened card', async () => {
    const restore = {
      isEditMode: true,
      shouldRestoreToAvailable: true,
      editBaseline: {values: baseValues},
      resolveEditProfileIdForSave: async () => 'current',
    };
    const empty = await setup(restore);
    await submit(empty.hook);
    expect(api.put).not.toHaveBeenCalled();
    expect(empty.setWizardStep).toHaveBeenCalledWith(1);

    const chosen = await setup({
      ...restore,
      formValues: {...baseValues, status: 'divorcedStatus'},
    });
    await submit(chosen.hook);
    expect(api.put).toHaveBeenCalledTimes(1);
    expect(api.put).toHaveBeenCalledWith(
      '/api/profiles/current',
      expect.objectContaining({
        status: 'active',
        maritalStatus: 'divorcedStatus',
        relationshipStatus: '',
      }),
    );
  });

  test('a duplicate code stays a duplicate-candidate error', async () => {
    mockPost.mockRejectedValueOnce(apiError(409, {error: 'duplicate'}));
    const {hook} = await setup();

    await submit(hook);

    expect(mockShowMessage).toHaveBeenCalledWith(
      expect.objectContaining({message: 'candidateAlreadyExists'}),
    );
    expect(endSession).not.toHaveBeenCalled();
  });

  test('candidate_permission_required from the server returns to step 1', async () => {
    mockPost.mockRejectedValueOnce(
      apiError(400, {error: 'candidate_permission_required'}),
    );
    const {hook, setWizardStep} = await setup();

    await submit(hook);

    expect(mockShowMessage).toHaveBeenCalledWith(
      expect.objectContaining({message: 'candidatePermissionRequired'}),
    );
    expect(setWizardStep).toHaveBeenCalledWith(1);
    expect(endSession).not.toHaveBeenCalled();
  });

  test('a new candidate with confirmed permission sends the consent flag', async () => {
    mockPost.mockResolvedValueOnce({data: {}});
    const {hook} = await setup({
      needsCandidatePermission: true,
      hasCandidatePermission: true,
    });

    await submit(hook);

    expect(mockPost).toHaveBeenCalledWith(
      '/api/profiles',
      expect.objectContaining({candidatePermissionConfirmed: true}),
    );
    expect(endSession).not.toHaveBeenCalled();
  });
});

describe('useWizardSubmit partner children count', () => {
  const mockPut = api.put as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    (getSessionRole as jest.Mock).mockResolvedValue('matchmaker');
    mockPost.mockResolvedValue({});
    mockPut.mockResolvedValue({});
  });

  const save = async (
    isEditMode: boolean,
    values: Record<string, string>,
    // What the card held when it was opened.
    loaded: Record<string, string> = {
      matchStatus: '["4"]',
      matchCountOfChildren: '[0,1]',
    },
  ) => {
    const {hook} = await setup({
      formValues: {...baseValues, ...values},
      editBaseline: {
        values: {
          ...baseValues,
          ...(values.matchCountOfChildren === undefined ? {} : loaded),
        },
      },
      isEditMode,
      resolveEditProfileIdForSave: async () => 'p1',
    });
    await submit(hook);

    return isEditMode ? mockPut.mock.calls[0][1] : mockPost.mock.calls[0][1];
  };

  const applicable = {
    matchStatus: '["2","5"]',
    matchCountOfChildren: '[0,3]',
  };
  const stale = {matchStatus: '["1","2"]', matchCountOfChildren: '[0,3]'};

  test.each([false, true])(
    'sends the count with a "with children" status (edit: %s)',
    async isEditMode => {
      const payload = await save(isEditMode, applicable);

      expect(payload.matchCountOfChildren).toEqual([0, 3]);
    },
  );

  test('create leaves out a stale count', async () => {
    const payload = await save(false, stale);

    expect(payload).not.toHaveProperty('matchCountOfChildren');
  });

  test.each([
    stale,
    {matchStatus: '[]', matchCountOfChildren: ''},
    {matchStatus: '["3"]', matchCountOfChildren: ''},
  ])('edit clears the stored count: %j', async values => {
    const payload = await save(true, values);

    expect(payload.matchCountOfChildren).toBe('');
  });

  test.each([
    [['4'], [0, 3]],
    [['1', '3'], ''],
  ])('edit of a saved card with statuses %j sends %j', async (matchStatus, sent) => {
    const loaded = getWizardValuesFromProfile({
      ...baseValues,
      matchStatus,
      matchCountOfChildren: [0, 3],
    });
    const payload = await save(true, loaded as Record<string, string>);

    expect(payload.matchCountOfChildren).toEqual(sent);
  });

  test('edit does not mention a count the card never had', async () => {
    const payload = await save(true, {matchStatus: '["1"]'});

    expect(payload).not.toHaveProperty('matchCountOfChildren');
  });
});

describe('useWizardSubmit edit payload', () => {
  const mockPut = api.put as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    (getSessionRole as jest.Mock).mockResolvedValue('matchmaker');
    mockPut.mockResolvedValue({});
  });

  const edit = (editBaseline: unknown) =>
    setup({
      isEditMode: true,
      editBaseline,
      resolveEditProfileIdForSave: async () => 'p1',
    });

  test('an untouched card is saved without rewriting any field', async () => {
    const {hook} = await edit({values: baseValues});

    await submit(hook);

    expect(mockPut).toHaveBeenCalledWith('/api/profiles/p1', {});
  });

  test('nothing is saved when the card was not loaded', async () => {
    const {hook} = await edit(null);

    await submit(hook);

    expect(mockPut).not.toHaveBeenCalled();
    expect(mockShowMessage).toHaveBeenCalledWith(
      expect.objectContaining({message: 'profileNotFoundForUpdate'}),
    );
  });
});

