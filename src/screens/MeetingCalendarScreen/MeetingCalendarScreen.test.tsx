import React from 'react';
import {act, render, waitFor} from '@testing-library/react-native';
import MeetingCalendarScreen from './MeetingCalendarScreen';
import api from '../../services/api';
import {getSessionUser} from '../../services/session';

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
}));

jest.mock('../../services/session', () => ({
  getSessionUser: jest.fn(),
}));

const tomorrowIso = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString();
};

describe('MeetingCalendarScreen', () => {
  afterEach(async () => {
    jest.clearAllMocks();
  });

  it('renders the empty state when there are no meetings', async () => {
    (getSessionUser as jest.Mock).mockResolvedValueOnce({
      role: 'admin',
      phone: '0500000000',
      id: 'admin1',
    });
    (api.get as jest.Mock).mockResolvedValueOnce({data: {profiles: []}});

    const {findByText} = await render(<MeetingCalendarScreen />);

    expect(await findByText('noMeetingsInCalendar')).toBeTruthy();
  });

  it('fetches profiles and renders a scheduled meeting', async () => {
    (getSessionUser as jest.Mock).mockResolvedValueOnce({
      role: 'admin',
      phone: '0500000000',
      id: 'admin1',
    });
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {
        profiles: [
          {
            _id: 'p1',
            fullName: 'Dana Cohen',
            phone: '0501111111',
            matcherPhone: '0500000000',
            meetingStatus: 'busy',
            meetingDate: tomorrowIso(),
            meetingTime: '10:00',
            meetingLocation: 'Cafe Central',
          },
        ],
      },
    });

    const {findByText} = await render(<MeetingCalendarScreen />);

    expect(await findByText('Dana Cohen')).toBeTruthy();
    expect(await findByText('Cafe Central')).toBeTruthy();
    expect(api.get).toHaveBeenCalledWith('/api/profiles');
  });

  it('does not crash when getSessionUser rejects (regression guard)', async () => {
    (getSessionUser as jest.Mock).mockRejectedValueOnce(
      new Error('session unavailable'),
    );
    (api.get as jest.Mock).mockResolvedValueOnce({data: {profiles: []}});
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    let component;
    await act(async () => {
      component = await render(<MeetingCalendarScreen />);
    });

    await waitFor(() => {
      expect(component!.getByText('noMeetingsInCalendar')).toBeTruthy();
    });

    warnSpy.mockRestore();
  });
});
