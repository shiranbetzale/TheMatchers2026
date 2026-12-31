import React from 'react';
import {fireEvent, render, waitFor} from '@testing-library/react-native';
import ChildrenScreen from './ChildrenScreen';
import api from '../../services/api';
import {clearSession} from '../../services/session';

const mockNavigate = jest.fn();
const mockDispatch = jest.fn();

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({navigate: mockNavigate, dispatch: mockDispatch}),
  useFocusEffect: (cb: () => void) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    require('react').useEffect(cb, [cb]);
  },
}));

jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {get: jest.fn()},
}));

jest.mock('../../services/session', () => ({
  ...jest.requireActual('../../services/session'),
  clearSession: jest.fn(),
}));

const SHARED_PHONE = '0501234567';

// Two candidates can share one phone number. They must stay separate cards.
const buildCandidate = (overrides: Record<string, unknown> = {}) => ({
  _id: 'candidate-a',
  fullName: 'Dana Levi',
  age: 20,
  gender: 'female',
  phone: SHARED_PHONE,
  images: ['https://example.test/dana.jpg'],
  status: 'active',
  ...overrides,
});

const mockProfiles = (active: unknown[], archived: unknown[] = []) => {
  (api.get as jest.Mock).mockImplementation(
    async (_url: string, config?: {params?: {status?: string}}) => ({
      data: {
        profiles: config?.params?.status === 'archived' ? archived : active,
      },
    }),
  );
};

describe('ChildrenScreen', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('lists every candidate the account manages, including ones that share a phone', async () => {
    mockProfiles([
      buildCandidate({_id: 'candidate-a', fullName: 'Dana Levi'}),
      buildCandidate({_id: 'candidate-b', fullName: 'Noa Levi'}),
    ]);

    const {getByText} = await render(<ChildrenScreen />);

    await waitFor(() => {
      expect(getByText('Dana Levi')).toBeTruthy();
      expect(getByText('Noa Levi')).toBeTruthy();
    });
  });

  it('opens the candidate that was tapped by its profile id, not by phone', async () => {
    mockProfiles([
      buildCandidate({_id: 'candidate-a', fullName: 'Dana Levi'}),
      buildCandidate({_id: 'candidate-b', fullName: 'Noa Levi'}),
    ]);

    const {getByText} = await render(<ChildrenScreen />);
    await waitFor(() => expect(getByText('Noa Levi')).toBeTruthy());

    fireEvent.press(getByText('Noa Levi'));

    expect(mockNavigate).toHaveBeenCalledWith(
      'Wizard',
      expect.objectContaining({
        mode: 'edit',
        profileId: 'candidate-b',
        fromChildrenList: true,
      }),
    );
  });

  it('starts a new candidate without a profile id or copied details', async () => {
    mockProfiles([buildCandidate()]);

    const {getByText, getByLabelText} = await render(<ChildrenScreen />);
    await waitFor(() => expect(getByText('Dana Levi')).toBeTruthy());

    fireEvent.press(getByLabelText('addChild'));

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    const [screen, params] = mockNavigate.mock.calls[0];
    expect(screen).toBe('Wizard');
    expect(params).toEqual(
      expect.objectContaining({mode: 'create', fromChildrenList: true}),
    );
    expect(params.profileId).toBeUndefined();
    // The account phone is prefilled inside the wizard, not passed here.
    expect(params.candidatePhone).toBeUndefined();
  });

  it('shows a header with the add and logout icons and no side menu', async () => {
    mockProfiles([buildCandidate()]);

    const {getByText, getByLabelText, queryByLabelText} = await render(
      <ChildrenScreen />,
    );
    await waitFor(() => expect(getByText('Dana Levi')).toBeTruthy());

    expect(getByLabelText('addChild')).toBeTruthy();
    expect(getByLabelText('logout')).toBeTruthy();
    expect(queryByLabelText('openMenu')).toBeNull();
  });

  it('shows an empty state with an Add Candidate button when the account has no candidates', async () => {
    mockProfiles([]);

    const {getByText, getByLabelText} = await render(<ChildrenScreen />);

    await waitFor(() => expect(getByText('childrenEmptyTitle')).toBeTruthy());
    fireEvent.press(getByLabelText('addCandidateButton'));

    expect(mockNavigate).toHaveBeenCalledWith(
      'Wizard',
      expect.objectContaining({mode: 'create', fromChildrenList: true}),
    );
  });

  it('shows the current status of each candidate', async () => {
    mockProfiles([
      buildCandidate({_id: 'a', fullName: 'Tamar'}),
      buildCandidate({_id: 'b', fullName: 'Ron'}),
    ]);

    const {getByText, getAllByText} = await render(<ChildrenScreen />);

    await waitFor(() => {
      expect(getByText('Tamar')).toBeTruthy();
      expect(getByText('Ron')).toBeTruthy();
      expect(getAllByText('childStatusActive')).toHaveLength(2);
    });
  });

  it('shows archived candidates with their archived status', async () => {
    mockProfiles([], [buildCandidate({_id: 'candidate-c', fullName: 'Tamar', status: 'archived'})]);

    const {getByText} = await render(<ChildrenScreen />);

    await waitFor(() => {
      expect(getByText('Tamar')).toBeTruthy();
      expect(getByText('childStatusArchived')).toBeTruthy();
    });
  });

  it('shows a proper empty state for an account with no profiles', async () => {
    mockProfiles([]);

    const {getByText, queryByText} = await render(<ChildrenScreen />);

    await waitFor(() => {
      expect(getByText('childrenEmptyTitle')).toBeTruthy();
      expect(getByText('childrenEmpty')).toBeTruthy();
    });
    expect(queryByText('childrenLoadError')).toBeNull();
  });

  it('shows a load error, not the empty state, when the request fails', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    (api.get as jest.Mock).mockRejectedValue(new Error('Network Error'));

    const {getByText, queryByText} = await render(<ChildrenScreen />);

    await waitFor(() => expect(getByText('childrenLoadError')).toBeTruthy());
    expect(queryByText('childrenEmptyTitle')).toBeNull();
  });

  it('signs out and returns to the login screen', async () => {
    mockProfiles([]);

    const {getByText, getByLabelText} = await render(<ChildrenScreen />);
    await waitFor(() => expect(getByText('childrenEmptyTitle')).toBeTruthy());

    fireEvent.press(getByLabelText('logout'));

    await waitFor(() => expect(clearSession).toHaveBeenCalled());
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({type: 'RESET'}),
    );
  });
});
