import React from 'react';
import {act, fireEvent, render} from '@testing-library/react-native';
import {AppState} from 'react-native';
import CalendarHeaderButton from './CalendarHeaderButton';
import {hasMeetingToday} from './todayMeetings';
import api from '../../services/api';
import {getSessionUser} from '../../services/session';
import {notifyProfilesChanged} from '../../services/profileChanges';

jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {get: jest.fn()},
}));

jest.mock('../../services/session', () => ({
  getSessionUser: jest.fn(),
}));

// Fixtures use the current date, because the check compares with the real clock.
const NOW = new Date();
const todayIso = new Date(
  NOW.getFullYear(),
  NOW.getMonth(),
  NOW.getDate(),
  19,
  0,
  0,
).toISOString();
const tomorrowIso = new Date(
  NOW.getFullYear(),
  NOW.getMonth(),
  NOW.getDate() + 1,
  19,
  0,
  0,
).toISOString();

const matchmaker = {id: 'mm-1', role: 'matchmaker', phone: '0500000900'} as any;

let isFocused = true;
let focusListeners: Array<() => void> = [];
const navigation = {
  isFocused: () => isFocused,
  addListener: (_event: 'focus', listener: () => void) => {
    focusListeners.push(listener);
    return () => {
      focusListeners = focusListeners.filter(item => item !== listener);
    };
  },
};

describe('hasMeetingToday', () => {
  it('is true for a busy meeting today assigned to this matchmaker', () => {
    expect(
      hasMeetingToday(
        [
          {
            meetingStatus: 'busy',
            meetingDate: todayIso,
            assignedMatchmaker: 'mm-1',
          },
        ],
        matchmaker,
        NOW,
      ),
    ).toBe(true);
  });

  it('is false for a meeting on another day', () => {
    expect(
      hasMeetingToday(
        [
          {
            meetingStatus: 'busy',
            meetingDate: tomorrowIso,
            assignedMatchmaker: 'mm-1',
          },
        ],
        matchmaker,
        NOW,
      ),
    ).toBe(false);
  });

  it('is false for a meeting today that is not assigned to this matchmaker', () => {
    expect(
      hasMeetingToday(
        [
          {
            meetingStatus: 'busy',
            meetingDate: todayIso,
            assignedMatchmaker: 'mm-2',
          },
        ],
        matchmaker,
        NOW,
      ),
    ).toBe(false);
  });

  // The date picker stores a day as its midnight, which is the day before in UTC.
  it.each([
    ['midnight that starts today', 0, 0, true],
    ['the last minute of today', 0, 24 * 60 - 1, true],
    ['the last minute of yesterday', 0, -1, false],
    ['midnight that starts tomorrow', 1, 0, false],
  ])('reads %s by the local day', (_name, days, minutes, expected) => {
    const meetingDate = new Date(
      NOW.getFullYear(),
      NOW.getMonth(),
      NOW.getDate() + days,
      0,
      minutes,
    ).toISOString();

    expect(
      hasMeetingToday(
        [{meetingStatus: 'busy', meetingDate, assignedMatchmaker: 'mm-1'}],
        matchmaker,
        NOW,
      ),
    ).toBe(expected);
  });

  it('counts for the collaborating matchmaker and for an admin', () => {
    const meeting = {
      meetingStatus: 'busy',
      meetingDate: todayIso,
      assignedMatchmaker: 'mm-2',
      collaborationMatchmaker: 'mm-1',
    };

    expect(hasMeetingToday([meeting], matchmaker, NOW)).toBe(true);
    expect(
      hasMeetingToday(
        [meeting],
        {id: 'a', role: 'admin', phone: ''} as any,
        NOW,
      ),
    ).toBe(true);
    expect(
      hasMeetingToday(
        [meeting],
        {id: 'mm-1', role: 'user', phone: ''} as any,
        NOW,
      ),
    ).toBe(false);
  });

  it('ignores a link the partner no longer returns, as the calendar does', () => {
    const card = {
      _id: 'a',
      partnerProfileId: 'b',
      meetingStatus: 'busy',
      meetingDate: todayIso,
      assignedMatchmaker: 'mm-1',
    };

    expect(
      hasMeetingToday(
        [card, {_id: 'b', partnerProfileId: 'c'}],
        matchmaker,
        NOW,
      ),
    ).toBe(false);
    expect(
      hasMeetingToday(
        [card, {_id: 'b', partnerProfileId: 'a'}],
        matchmaker,
        NOW,
      ),
    ).toBe(true);
    expect(hasMeetingToday([card], matchmaker, NOW)).toBe(true);
  });

  it('is false when the meeting is not busy', () => {
    expect(
      hasMeetingToday(
        [
          {
            meetingStatus: 'available',
            meetingDate: todayIso,
            assignedMatchmaker: 'mm-1',
          },
        ],
        matchmaker,
        NOW,
      ),
    ).toBe(false);
  });
});

describe('CalendarHeaderButton', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    isFocused = true;
    focusListeners = [];
    (getSessionUser as jest.Mock).mockResolvedValue(matchmaker);
  });

  it('shows a green dot when the matchmaker has a meeting today', async () => {
    (api.get as jest.Mock).mockResolvedValue({
      data: {
        profiles: [
          {
            meetingStatus: 'busy',
            meetingDate: todayIso,
            assignedMatchmaker: 'mm-1',
          },
        ],
      },
    });

    const {findByTestId} = await render(
      <CalendarHeaderButton
        routeName="AllCardsScreen"
        navigation={navigation}
        onPress={() => {}}
      />,
    );

    expect(await findByTestId('calendar-dot-today')).toBeTruthy();
  });

  it('shows a red dot when there is no meeting today', async () => {
    (api.get as jest.Mock).mockResolvedValue({data: {profiles: []}});

    const {findByTestId} = await render(
      <CalendarHeaderButton
        routeName="AllCardsScreen"
        navigation={navigation}
        onPress={() => {}}
      />,
    );

    expect(await findByTestId('calendar-dot-none')).toBeTruthy();
  });

  it('is hidden on the wizard and makes no request', async () => {
    const {queryByTestId} = await render(
      <CalendarHeaderButton
        routeName="Wizard"
        navigation={navigation}
        onPress={() => {}}
      />,
    );

    expect(queryByTestId('button-calendarHeader')).toBeNull();
    expect(api.get).not.toHaveBeenCalled();
  });

  it('calls onPress when pressed', async () => {
    (api.get as jest.Mock).mockResolvedValue({data: {profiles: []}});
    const onPress = jest.fn();

    const {getByTestId, findByTestId} = await render(
      <CalendarHeaderButton
        routeName="AllCardsScreen"
        navigation={navigation}
        onPress={onPress}
      />,
    );
    await findByTestId('calendar-dot-none');

    fireEvent.press(getByTestId('button-calendarHeader'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  const meetingOn = (meetingDate: string) => ({
    data: {
      profiles: [
        {meetingStatus: 'busy', meetingDate, assignedMatchmaker: 'mm-1'},
      ],
    },
  });
  const none = {data: {profiles: []}};
  const open = async () => {
    const view = await render(
      <CalendarHeaderButton
        routeName="MainScreen"
        navigation={navigation}
        onPress={() => {}}
      />,
    );
    await act(async () => {});
    return view;
  };
  const returnToScreen = () =>
    act(async () => focusListeners.forEach(listener => listener()));
  const writeCard = () => act(async () => notifyProfilesChanged());

  it.each([
    ['scheduling a meeting for today', none, meetingOn(todayIso), 'today'],
    [
      "moving today's meeting to another day",
      meetingOn(todayIso),
      meetingOn(tomorrowIso),
      'none',
    ],
    ['cancelling the meeting', meetingOn(todayIso), none, 'none'],
  ])('updates the dot after %s', async (_name, before, after, dot) => {
    (api.get as jest.Mock).mockResolvedValue(before);
    const view = await open();
    (api.get as jest.Mock).mockResolvedValue(after);

    await writeCard();

    expect(view.getByTestId(`calendar-dot-${dot}`)).toBeTruthy();
  });

  it('reads the meetings again when its screen is returned to', async () => {
    (api.get as jest.Mock).mockResolvedValue(none);
    const view = await open();
    (api.get as jest.Mock).mockResolvedValue(meetingOn(todayIso));

    await returnToScreen();

    expect(view.getByTestId('calendar-dot-today')).toBeTruthy();
  });

  it('leaves a card write to be read on return while another screen is in front', async () => {
    (api.get as jest.Mock).mockResolvedValue(none);
    await open();
    isFocused = false;

    await writeCard();

    expect(api.get).toHaveBeenCalledTimes(1);
  });

  it('reads the meetings again when the app comes back to the foreground', async () => {
    const addListener = jest.spyOn(AppState, 'addEventListener');
    (api.get as jest.Mock).mockResolvedValue(none);
    const view = await open();
    (api.get as jest.Mock).mockResolvedValue(meetingOn(todayIso));

    await act(async () => {
      addListener.mock.calls.forEach(([, listener]) => listener('active'));
    });

    expect(view.getByTestId('calendar-dot-today')).toBeTruthy();
  });

  it('reads in the background, without the screen loader', async () => {
    (api.get as jest.Mock).mockResolvedValue(none);

    await open();

    expect(api.get).toHaveBeenCalledWith('/api/profiles', {
      skipLoader: true,
      silentNetworkError: true,
    });
  });
});
