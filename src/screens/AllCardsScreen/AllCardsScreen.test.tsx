import React from 'react';
import {act, fireEvent, render, waitFor} from '@testing-library/react-native';
import AllCardsScreen from './AllCardsScreen';
import api from '../../services/api';
import {getSessionRole, getSessionUser} from '../../services/session';

const mockNavigate = jest.fn();

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({navigate: mockNavigate}),
  useRoute: () => ({params: {}}),
  useFocusEffect: (callback: () => void | (() => void)) => {
    const React = require('react');
    React.useEffect(() => callback(), [callback]);
  },
}));

jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    delete: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
  },
}));

jest.mock('../../services/session', () => ({
  ...jest.requireActual('../../services/session'),
  getSessionUser: jest.fn(),
  getSessionRole: jest.fn(),
}));

const mockShowMessage = jest.fn();

jest.mock('../../utils/MessageProvider', () => ({
  ...jest.requireActual('../../utils/MessageProvider'),
  useMessage: () => ({showMessage: mockShowMessage, hideMessage: jest.fn()}),
}));

const mockedApi = api as jest.Mocked<typeof api>;
const mockedGetSessionUser = getSessionUser as jest.Mock;
const mockedGetSessionRole = getSessionRole as jest.Mock;

const buildProfile = (overrides: Record<string, unknown> = {}) => ({
  _id: 'profile-1',
  fullName: 'Dana Cohen',
  phone: '0501112222',
  gender: 'female',
  age: 27,
  ...overrides,
});

beforeEach(async () => {
  jest.clearAllMocks();
  mockedGetSessionUser.mockResolvedValue({id: 'user-1'});
  mockedGetSessionRole.mockResolvedValue('matchmaker');
});

describe('AllCardsScreen', () => {
  it('shows a loading state before profiles finish loading', async () => {
    let resolveRequest: (value: unknown) => void = () => {};
    mockedApi.get.mockReturnValue(
      new Promise(resolve => {
        resolveRequest = resolve;
      }) as any,
    );

    const {getByLabelText} = await render(<AllCardsScreen />);

    expect(getByLabelText('cardsLoading')).toBeTruthy();

    await act(async () => {
      resolveRequest({data: {profiles: []}});
    });
  });

  it('fetches and renders profiles from the API on mount', async () => {
    mockedApi.get.mockResolvedValue({
      data: {profiles: [buildProfile()]},
    });

    const {getByText} = await render(<AllCardsScreen />);

    await waitFor(() => expect(getByText('Dana Cohen')).toBeTruthy());

    expect(mockedApi.get).toHaveBeenCalledWith(
      '/api/profiles',
      expect.objectContaining({params: undefined}),
    );
  });

  it('shows the empty state and does not crash when the fetch fails', async () => {
    mockedApi.get.mockRejectedValue(new Error('network down'));

    const {getByText} = await render(<AllCardsScreen />);

    await waitFor(() => expect(getByText('noCardsYet')).toBeTruthy());
  });

  it('navigates to the Wizard screen when adding a new candidate', async () => {
    mockedApi.get.mockResolvedValue({data: {profiles: []}});

    const {getByLabelText, queryByLabelText} = await render(<AllCardsScreen />);

    await waitFor(() => expect(queryByLabelText('cardsLoading')).toBeNull());

    await fireEvent.press(getByLabelText('addCandidate'));

    expect(mockNavigate).toHaveBeenCalledWith(
      'Wizard',
      expect.objectContaining({mode: 'create'}),
    );
  });

  it('navigates to MatchCardsScreen when a card is pressed', async () => {
    mockedApi.get.mockResolvedValue({data: {profiles: [buildProfile()]}});

    const {getByLabelText} = await render(<AllCardsScreen />);

    await waitFor(() => expect(getByLabelText('Dana Cohen')).toBeTruthy());

    await fireEvent.press(getByLabelText('Dana Cohen'));

    expect(mockNavigate).toHaveBeenCalledWith(
      'MatchCardsScreen',
      expect.objectContaining({card: expect.objectContaining({name: 'Dana Cohen'})}),
    );
  });

  it('deletes a candidate as admin, calls the API and shows a success message', async () => {
    mockedGetSessionRole.mockResolvedValue('admin');
    mockedApi.get.mockResolvedValue({data: {profiles: [buildProfile()]}});
    mockedApi.delete.mockResolvedValue({data: {}});

    const {getByLabelText, queryByText} = await render(<AllCardsScreen />);

    await waitFor(() => expect(getByLabelText('deleteCandidate')).toBeTruthy());

    await fireEvent.press(getByLabelText('deleteCandidate'));

    expect(mockShowMessage).toHaveBeenCalledWith(
      expect.objectContaining({onConfirm: expect.any(Function)}),
    );

    const confirmCall = mockShowMessage.mock.calls.find(
      call => call[0].onConfirm,
    );

    await act(async () => {
      await confirmCall![0].onConfirm();
    });

    expect(mockedApi.delete).toHaveBeenCalledWith('/api/profiles/profile-1');
    expect(mockShowMessage).toHaveBeenCalledWith({
      type: 'success',
      message: 'candidateDeleted',
    });
    expect(queryByText('Dana Cohen')).toBeNull();
  });

  it('shows an error message when deleting a candidate fails', async () => {
    mockedGetSessionRole.mockResolvedValue('admin');
    mockedApi.get.mockResolvedValue({data: {profiles: [buildProfile()]}});
    mockedApi.delete.mockRejectedValue(new Error('delete failed'));

    const {getByLabelText} = await render(<AllCardsScreen />);

    await waitFor(() => expect(getByLabelText('deleteCandidate')).toBeTruthy());

    await fireEvent.press(getByLabelText('deleteCandidate'));

    const confirmCall = mockShowMessage.mock.calls.find(
      call => call[0].onConfirm,
    );

    await act(async () => {
      await confirmCall![0].onConfirm();
    });

    expect(mockShowMessage).toHaveBeenCalledWith({
      type: 'error',
      message: 'candidateDeleteError',
    });
  });
});
