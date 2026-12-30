import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import CalendarHeaderButton from './CalendarHeaderButton';
import {hasMeetingToday} from './todayMeetings';
import api from '../../services/api';
import {getSessionUser} from '../../services/session';

jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {get: jest.fn()},
}));

jest.mock('../../services/session', () => ({
  getSessionUser: jest.fn(),
}));

// Fixtures use the current date, because the check compares with the real clock.
const NOW = new Date();
const todayIso = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate(), 19, 0, 0).toISOString();
const tomorrowIso = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() + 1, 19, 0, 0).toISOString();

const matchmaker = {id: 'mm-1', role: 'matchmaker', phone: '0500000900'} as any;

describe('hasMeetingToday', () => {
  it('is true for a busy meeting today assigned to this matchmaker', () => {
    expect(
      hasMeetingToday([{meetingStatus: 'busy', meetingDate: todayIso, assignedMatchmaker: 'mm-1'}], matchmaker, NOW),
    ).toBe(true);
  });

  it('is false for a meeting on another day', () => {
    expect(
      hasMeetingToday([{meetingStatus: 'busy', meetingDate: tomorrowIso, assignedMatchmaker: 'mm-1'}], matchmaker, NOW),
    ).toBe(false);
  });

  it('is false for a meeting today that is not assigned to this matchmaker', () => {
    expect(
      hasMeetingToday([{meetingStatus: 'busy', meetingDate: todayIso, assignedMatchmaker: 'mm-2'}], matchmaker, NOW),
    ).toBe(false);
  });

  it('is false when the meeting is not busy', () => {
    expect(
      hasMeetingToday([{meetingStatus: 'available', meetingDate: todayIso, assignedMatchmaker: 'mm-1'}], matchmaker, NOW),
    ).toBe(false);
  });
});

describe('CalendarHeaderButton', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getSessionUser as jest.Mock).mockResolvedValue(matchmaker);
  });

  it('shows a green dot when the matchmaker has a meeting today', async () => {
    (api.get as jest.Mock).mockResolvedValue({
      data: {profiles: [{meetingStatus: 'busy', meetingDate: todayIso, assignedMatchmaker: 'mm-1'}]},
    });

    const {findByTestId} = await render(
      <CalendarHeaderButton routeName="AllCardsScreen" onPress={() => {}} />,
    );

    expect(await findByTestId('calendar-dot-today')).toBeTruthy();
  });

  it('shows a red dot when there is no meeting today', async () => {
    (api.get as jest.Mock).mockResolvedValue({data: {profiles: []}});

    const {findByTestId} = await render(
      <CalendarHeaderButton routeName="AllCardsScreen" onPress={() => {}} />,
    );

    expect(await findByTestId('calendar-dot-none')).toBeTruthy();
  });

  it('is hidden on the wizard and makes no request', async () => {
    const {queryByTestId} = await render(
      <CalendarHeaderButton routeName="Wizard" onPress={() => {}} />,
    );

    expect(queryByTestId('button-calendarHeader')).toBeNull();
    expect(api.get).not.toHaveBeenCalled();
  });

  it('calls onPress when pressed', async () => {
    (api.get as jest.Mock).mockResolvedValue({data: {profiles: []}});
    const onPress = jest.fn();

    const {getByTestId, findByTestId} = await render(
      <CalendarHeaderButton routeName="AllCardsScreen" onPress={onPress} />,
    );
    await findByTestId('calendar-dot-none');

    fireEvent.press(getByTestId('button-calendarHeader'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
