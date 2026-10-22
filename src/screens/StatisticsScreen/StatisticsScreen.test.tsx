import React from 'react';
import {act, render, waitFor} from '@testing-library/react-native';
import StatisticsScreen from './StatisticsScreen';
import api from '../../services/api';

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useFocusEffect: (cb: () => void) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    require("react").useEffect(cb, [cb]);
  },
}));

jest.mock('../../services/api', () => ({
  get: jest.fn(),
}));

describe('StatisticsScreen', () => {
  afterEach(async () => {
    jest.clearAllMocks();
  });

  it('renders without throwing (regression guard for GeneralStyle/Colors keys)', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({data: {stats: {}}});

    let component;
    await act(async () => {
      component = await render(<StatisticsScreen />);
    });

    expect(component).toBeTruthy();
  });

  it('fetches and renders stats sections on focus', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {
        stats: {
          users: {total: 10, active: 5},
        },
      },
    });

    const {getByText} = await render(<StatisticsScreen />);

    await waitFor(() => {
      expect(getByText('10')).toBeTruthy();
    });
    expect(getByText('5')).toBeTruthy();
    expect(api.get).toHaveBeenCalledWith('/api/stats');
  });

  it('shows an error message and does not crash when the fetch fails', async () => {
    (api.get as jest.Mock).mockRejectedValueOnce(new Error('network down'));
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    const {getByText} = await render(<StatisticsScreen />);

    await waitFor(() => {
      expect(getByText('statisticsError')).toBeTruthy();
    });

    warnSpy.mockRestore();
  });
});
