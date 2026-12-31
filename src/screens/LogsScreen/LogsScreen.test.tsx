import React from 'react';
import {FlatList} from 'react-native';
import {fireEvent, render, waitFor} from '@testing-library/react-native';
import LogsScreen from './LogsScreen';
import api from '../../services/api';
import Clipboard from '@react-native-clipboard/clipboard';
import {getByType} from '../../testUtils/hostQueries';

const mockShowMessage = jest.fn();

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useFocusEffect: (cb: () => void) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    require("react").useEffect(cb, [cb]);
  },
}));

jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {get: jest.fn()},
}));

jest.mock('../../utils/MessageProvider', () => ({
  ...jest.requireActual('../../utils/MessageProvider'),
  useMessage: () => ({showMessage: mockShowMessage, hideMessage: jest.fn()}),
}));

describe('LogsScreen', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
  });

  it('fetches logs on focus and renders an empty state when there are none', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({data: {logs: []}});

    const {getByText} = await render(<LogsScreen />);

    await waitFor(() => expect(getByText('logsEmpty')).toBeTruthy());
    expect(api.get).toHaveBeenCalledWith('/api/logs');
  });

  it('renders log entries returned from the API with a role and a pseudonymous reference', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {
        logs: [
          {
            id: '1',
            action: 'profileCreated',
            message: 'A profile was created',
            userRole: 'matchmaker',
            userRef: '0123456789abcdef',
            createdAt: '2024-01-01T10:00:00.000Z',
          },
        ],
      },
    });

    const {getByText} = await render(<LogsScreen />);

    await waitFor(() => expect(getByText('profileCreated')).toBeTruthy());
    expect(getByText('A profile was created')).toBeTruthy();
    expect(getByText(/logsRoleMatchmaker · logsUserRef: .*0123456789abcdef/)).toBeTruthy();
  });

  it('shows a legacy record without its name or phone number', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {
        logs: [
          {
            id: '4',
            action: 'loginFailed',
            message: 'Login failed',
            userName: 'Dana Cohen',
            userPhone: '0501234567',
            createdAt: '2024-01-01T10:00:00.000Z',
          },
        ],
      },
    });

    const {getByText, queryByText} = await render(<LogsScreen />);

    await waitFor(() => expect(getByText('loginFailed')).toBeTruthy());
    expect(getByText('logsUserNotRecorded')).toBeTruthy();
    expect(queryByText(/Dana/)).toBeNull();
    expect(queryByText(/0501234567/)).toBeNull();
  });

  it('shows a legacy record with no role and no reference as not recorded', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {logs: [{id: '5', action: 'oldAction', userName: 'Dana'}]},
    });

    const {getByText} = await render(<LogsScreen />);

    await waitFor(() => expect(getByText('oldAction')).toBeTruthy());
    expect(getByText('logsUserNotRecorded')).toBeTruthy();
  });

  it('searches by role and reference, but never by a legacy name or phone number', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {
        logs: [
          {id: 'a', action: 'newEntry', userRole: 'admin', userRef: 'aaaa1111bbbb2222'},
          {id: 'b', action: 'oldEntry', userName: 'Dana', userPhone: '0501234567'},
        ],
      },
    });

    const {getByText, getByPlaceholderText, queryByText} = await render(<LogsScreen />);
    await waitFor(() => expect(getByText('newEntry')).toBeTruthy());
    const search = getByPlaceholderText('logsSearchPlaceholder');

    fireEvent.changeText(search, 'logsRoleAdmin');
    await waitFor(() => expect(queryByText('oldEntry')).toBeNull());
    expect(getByText('newEntry')).toBeTruthy();

    fireEvent.changeText(search, 'aaaa1111');
    await waitFor(() => expect(getByText('newEntry')).toBeTruthy());
    expect(queryByText('oldEntry')).toBeNull();

    fireEvent.changeText(search, 'Dana');
    await waitFor(() => expect(getByText('logsNoSearchResults')).toBeTruthy());

    fireEvent.changeText(search, '0501234567');
    await waitFor(() => expect(getByText('logsNoSearchResults')).toBeTruthy());
  });

  it('copies an entry without a legacy name or phone number', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {
        logs: [
          {id: 'c', action: 'copyMe', message: 'msg', userName: 'Dana', userPhone: '0501234567'},
        ],
      },
    });
    const setString = jest.spyOn(Clipboard, 'setString').mockImplementation(() => {});

    const {getByText, getByLabelText} = await render(<LogsScreen />);
    await waitFor(() => expect(getByText('copyMe')).toBeTruthy());

    fireEvent.press(getByLabelText('copyLogEntry'));

    expect(setString).toHaveBeenCalledTimes(1);
    expect(setString.mock.calls[0][0]).not.toMatch(/Dana|0501234567/);
    setString.mockRestore();
  });

  it('falls back to logsUnknownAction when a log has no action', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {logs: [{id: '2'}]},
    });

    const {getByText} = await render(<LogsScreen />);

    await waitFor(() => expect(getByText('logsUnknownAction')).toBeTruthy());
  });

  it('accepts a bare array response body', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: [{id: '3', action: 'profileArchived'}],
    });

    const {getByText} = await render(<LogsScreen />);

    await waitFor(() => expect(getByText('profileArchived')).toBeTruthy());
  });

  it('shows logsEndpointMissing when the API responds with 404', async () => {
    (api.get as jest.Mock).mockRejectedValueOnce({response: {status: 404}});

    await render(<LogsScreen />);

    await waitFor(() =>
      expect(mockShowMessage).toHaveBeenCalledWith({
        type: 'error',
        message: 'logsEndpointMissing',
      }),
    );
  });

  it('shows logsLoadError for other failures and does not crash', async () => {
    (api.get as jest.Mock).mockRejectedValueOnce(new Error('network down'));

    const {getByText} = await render(<LogsScreen />);

    await waitFor(() =>
      expect(mockShowMessage).toHaveBeenCalledWith({
        type: 'error',
        message: 'logsLoadError',
      }),
    );
    expect(getByText('logsEmpty')).toBeTruthy();
  });

  it('refetches logs when the list is pulled to refresh', async () => {
    (api.get as jest.Mock).mockResolvedValue({data: {logs: []}});

    const {getByText} = await render(<LogsScreen />);
    await waitFor(() => expect(getByText('logsEmpty')).toBeTruthy());

    await fireEvent(getByType(FlatList), 'refresh');

    await waitFor(() => expect(api.get).toHaveBeenCalledTimes(2));
  });
});
