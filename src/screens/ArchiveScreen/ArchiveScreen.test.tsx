import React from 'react';
import {act, fireEvent, render, waitFor} from '@testing-library/react-native';
import ArchiveScreen from './ArchiveScreen';
import api from '../../services/api';
import {getSessionRole, getSessionUser} from '../../services/session';

const mockNavigate = jest.fn();

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({navigate: mockNavigate}),
  useFocusEffect: (cb: () => void) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    require("react").useEffect(cb, [cb]);
  },
}));

jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {get: jest.fn(), delete: jest.fn()},
}));

jest.mock('../../services/session', () => ({
  ...jest.requireActual('../../services/session'),
  getSessionRole: jest.fn(),
  getSessionUser: jest.fn(),
}));

const mockShowMessage = jest.fn();

jest.mock('../../utils/MessageProvider', () => ({
  ...jest.requireActual('../../utils/MessageProvider'),
  useMessage: () => ({showMessage: mockShowMessage, hideMessage: jest.fn()}),
}));

jest.mock('../../components/CustomFilter/CustomFilter', () => {
  const RNReact = require('react');
  return {
    __esModule: true,
    default: ({onApply}: any) =>
      RNReact.createElement('CustomFilterMock', {
        testID: 'custom-filter-mock',
        onApplyPress: () => onApply({name: 'Dana'}),
      }),
  };
});

jest.mock('../../components/CustomOrderBy/CustomOrderBy', () => {
  const RNReact = require('react');
  return {
    __esModule: true,
    default: () =>
      RNReact.createElement('CustomOrderByMock', {
        testID: 'custom-order-by-mock',
      }),
  };
});

const buildProfile = (overrides: Record<string, unknown> = {}) => ({
  _id: 'profile-1',
  fullName: 'Dana Levi',
  age: 28,
  gender: 'female',
  relationshipStatus: 'engaged',
  partnerName: 'Yossi Cohen',
  matcherName: 'Ronit',
  city: 'Tel Aviv',
  images: [],
  assignedMatchmaker: 'matchmaker-1',
  ...overrides,
});

describe('ArchiveScreen', () => {
  beforeEach(async () => {
    (getSessionRole as jest.Mock).mockResolvedValue('matchmaker');
    (getSessionUser as jest.Mock).mockResolvedValue({id: 'matchmaker-1'});
  });

  afterEach(async () => {
    jest.clearAllMocks();
  });

  it('renders without crashing before the fetch resolves', async () => {
    (api.get as jest.Mock).mockReturnValueOnce(new Promise(() => {}));

    const component = await render(<ArchiveScreen />);

    expect(component).toBeTruthy();
  });

  it('fetches archived profiles and renders card content on success', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {profiles: [buildProfile()]},
    });

    const {getByText} = await render(<ArchiveScreen />);

    await waitFor(() => {
      expect(getByText('Dana Levi + Yossi Cohen')).toBeTruthy();
    });

    expect(api.get).toHaveBeenCalledWith('/api/profiles', {
      params: {status: 'archived'},
    });
    expect(getByText('engagedStatusFemale')).toBeTruthy();
  });

  it('shows both cards but only lets the assigned matchmaker restore their own', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {
        profiles: [
          buildProfile({partnerProfileId: 'profile-2'}),
          buildProfile({
            _id: 'profile-2',
            fullName: 'Yossi Cohen',
            partnerProfileId: 'profile-1',
            partnerName: 'Dana Levi',
            assignedMatchmaker: 'matchmaker-2',
          }),
        ],
      },
    });
    const view = await render(<ArchiveScreen />);
    expect(await view.findByText('Dana Levi + Yossi Cohen')).toBeTruthy();
    expect(view.getByText('Yossi Cohen + Dana Levi')).toBeTruthy();
    const restore = view.getByLabelText('restoreToActiveList');
    await fireEvent.press(restore);
    expect(mockNavigate).toHaveBeenCalledWith(
      'Wizard',
      expect.objectContaining({profileId: 'profile-1', restoreToAvailable: true}),
    );
  });

  it('marks the remaining card as pending without showing the former partner', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {profiles: [buildProfile({
        status: 'archived',
        archivedReason: 'pending_status',
        relationshipStatus: '',
        partnerName: '',
      })]},
    });
    const view = await render(<ArchiveScreen />);
    expect(await view.findByText('pendingStatusUpdate')).toBeTruthy();
    expect(view.queryByText(/Dana Levi \+/)).toBeNull();
    expect(view.getByLabelText('restoreToActiveList')).toBeTruthy();
  });

  it('shows the empty state when there are no archived profiles', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({data: {profiles: []}});

    const {getByText} = await render(<ArchiveScreen />);

    await waitFor(() => {
      expect(getByText('archiveEmptyTitle')).toBeTruthy();
    });
  });

  it('shows the empty state and does not crash when the fetch fails', async () => {
    (api.get as jest.Mock).mockRejectedValueOnce(new Error('network down'));
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const {getByText} = await render(<ArchiveScreen />);

    await waitFor(() => {
      expect(getByText('archiveEmptyTitle')).toBeTruthy();
    });

    errorSpy.mockRestore();
  });

  it('navigates to the Wizard screen to restore a profile', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {profiles: [buildProfile()]},
    });

    const {getByLabelText} = await render(<ArchiveScreen />);

    await waitFor(() => {
      expect(getByLabelText('restoreToActiveList')).toBeTruthy();
    });

    await fireEvent.press(getByLabelText('restoreToActiveList'));

    expect(mockNavigate).toHaveBeenCalledWith('Wizard', {
      mode: 'edit',
      profileId: 'profile-1',
      card: expect.objectContaining({profileId: 'profile-1'}),
      restoreToAvailable: true,
    });
  });

  it('does not show a delete button for non-admin users', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {profiles: [buildProfile()]},
    });

    const {getByText, queryByLabelText} = await render(<ArchiveScreen />);

    await waitFor(() => {
      expect(getByText('Dana Levi + Yossi Cohen')).toBeTruthy();
    });

    expect(queryByLabelText('deleteCandidate')).toBeNull();
  });

  it('deletes a candidate profile when confirmed by an admin', async () => {
    (getSessionRole as jest.Mock).mockResolvedValue('admin');
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {profiles: [buildProfile()]},
    });
    (api.delete as jest.Mock).mockResolvedValueOnce({});

    const {getByLabelText, queryByLabelText} = await render(<ArchiveScreen />);

    await waitFor(() => {
      expect(getByLabelText('deleteCandidate')).toBeTruthy();
    });

    await fireEvent.press(getByLabelText('deleteCandidate'));

    expect(mockShowMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'error',
        title: 'deleteCandidateTitle',
      }),
    );

    const onConfirm = mockShowMessage.mock.calls[0][0].onConfirm;
    await act(async () => {
      await onConfirm();
    });

    expect(api.delete).toHaveBeenCalledWith('/api/profiles/profile-1');
    await waitFor(() => {
      expect(queryByLabelText('deleteCandidate')).toBeNull();
    });
  });

  it('toggles the filter panel and applies filter values', async () => {
    (api.get as jest.Mock).mockResolvedValue({
      data: {
        profiles: [
          buildProfile({_id: 'profile-1', fullName: 'Dana Levi'}),
          buildProfile({_id: 'profile-2', fullName: 'Michal Cohen'}),
        ],
      },
    });

    const {getByTestId, queryByText, getByText, getAllByText} = await render(
      <ArchiveScreen />,
    );

    await waitFor(() => {
      expect(getByText('Dana Levi + Yossi Cohen')).toBeTruthy();
    });

    await fireEvent.press(getAllByText('filter')[0]);

    const filterMock = getByTestId('custom-filter-mock');
    await act(async () => {
      await fireEvent(filterMock, 'onApplyPress');
    });

    await waitFor(() => {
      expect(queryByText('Michal Cohen + Yossi Cohen')).toBeNull();
    });
    expect(getByText('Dana Levi + Yossi Cohen')).toBeTruthy();
  });
});
