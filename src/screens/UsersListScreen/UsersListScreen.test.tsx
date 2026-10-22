import React from 'react';
import {act, render, waitFor} from '@testing-library/react-native';
import UsersListScreen from './UsersListScreen';
import api from '../../services/api';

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
  get: jest.fn(),
  put: jest.fn(),
  delete: jest.fn(),
}));

describe('UsersListScreen', () => {
  afterEach(async () => {
    jest.clearAllMocks();
  });

  it('fetches users exactly once on mount/focus (regression guard for duplicate fetch)', async () => {
    (api.get as jest.Mock).mockResolvedValue({data: {users: []}});

    await act(async () => {
      await render(<UsersListScreen />);
    });

    expect(api.get).toHaveBeenCalledTimes(1);
    expect(api.get).toHaveBeenCalledWith('/api/users/all');
  });

  it('renders fetched users', async () => {
    (api.get as jest.Mock).mockResolvedValue({
      data: {
        users: [
          {
            _id: 'u1',
            fullName: 'Dana Cohen',
            phone: '0501111111',
            email: 'dana@example.com',
            role: 'matchmaker',
            gender: 'female',
          },
        ],
      },
    });

    const {findByText} = await render(<UsersListScreen />);

    expect(await findByText('Dana Cohen')).toBeTruthy();
  });

  it('shows the empty state and does not crash when the fetch fails', async () => {
    (api.get as jest.Mock).mockRejectedValue(new Error('network down'));

    let component;
    await act(async () => {
      component = await render(<UsersListScreen />);
    });

    await waitFor(() => {
      expect(component!.getByText('noUsersFound')).toBeTruthy();
    });
  });
});
