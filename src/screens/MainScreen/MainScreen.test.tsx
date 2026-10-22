import React from 'react';
import {fireEvent, render, waitFor} from '@testing-library/react-native';
import MainScreen from './MainScreen';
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
  default: {get: jest.fn()},
}));

jest.mock('../../services/session', () => ({
  getSessionRole: jest.fn(),
  getSessionUser: jest.fn(),
}));

jest.mock('../../utils/generalFunction', () => ({
  ...jest.requireActual('../../utils/generalFunction'),
  mapProfileToCard: (profile: any) => profile,
}));

jest.mock('../../components/MatchCard/MatchCard', () => {
  const ReactActual = require('react');
  const {Text: RNText} = require('react-native');
  return {
    __esModule: true,
    default: (props: any) =>
      ReactActual.createElement(RNText, null, props.name),
  };
});

const recentDate = new Date().toISOString();
const oldDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

const baseCards = [
  {
    profileId: 'p1',
    name: 'Card One Recent',
    status: 'active',
    createdAt: recentDate,
  },
  {
    profileId: 'p1b',
    name: 'Card One Old',
    status: 'active',
    createdAt: oldDate,
  },
  {
    profileId: 'p2',
    name: 'Card Archived',
    status: 'archived',
    createdAt: recentDate,
  },
  {
    profileId: 'p3',
    partnerProfileId: 'p4',
    name: 'Card Married',
    relationshipStatus: 'married',
    partnerOutsideApp: false,
    createdAt: oldDate,
  },
  {
    profileId: 'p5',
    name: 'Card Engaged Outside',
    relationshipStatus: 'engaged',
    partnerOutsideApp: true,
    createdAt: oldDate,
  },
];

describe('MainScreen', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    (getSessionRole as jest.Mock).mockResolvedValue('matchmaker');
    (getSessionUser as jest.Mock).mockResolvedValue({name: 'Dana'});
  });

  it('renders the hero stats and matcher name after loading profiles', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {profiles: baseCards},
    });

    const {getByText, getByTestId} = await render(<MainScreen />);

    await waitFor(() => expect(getByText('Dana')).toBeTruthy());
    expect(api.get).toHaveBeenCalledWith('/api/profiles', {
      params: {status: 'all'},
    });

    expect(getByText('2')).toBeTruthy();
    expect(getByText('0')).toBeTruthy();
    expect(getByTestId('button-allCards')).toBeTruthy();
  });

  it('renders only active cards in the recent cards list', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {profiles: baseCards},
    });

    const {getByText, queryByText} = await render(<MainScreen />);

    await waitFor(() => expect(getByText('Card One Recent')).toBeTruthy());
    expect(getByText('Card One Old')).toBeTruthy();
    expect(queryByText('Card Archived')).toBeNull();
    expect(queryByText('Card Married')).toBeNull();
    expect(queryByText('Card Engaged Outside')).toBeNull();
  });

  it('shows noCardsYet once loaded when there are no active cards', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({data: {profiles: []}});

    const {getByText} = await render(<MainScreen />);

    await waitFor(() => expect(getByText('noCardsYet')).toBeTruthy());
  });

  it('does not crash and clears cards when the fetch fails', async () => {
    (api.get as jest.Mock).mockRejectedValueOnce(new Error('network down'));
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    const {getByText} = await render(<MainScreen />);

    await waitFor(() => expect(getByText('noCardsYet')).toBeTruthy());

    warnSpy.mockRestore();
  });

  it('navigates to the match card screen when a recent card is pressed', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {profiles: baseCards},
    });

    const {getByText} = await render(<MainScreen />);

    await waitFor(() => expect(getByText('Card One Recent')).toBeTruthy());
    await fireEvent.press(getByText('Card One Recent'));

    expect(mockNavigate).toHaveBeenCalledWith(
      'MatchCardsScreen',
      expect.objectContaining({card: expect.objectContaining({profileId: 'p1'})}),
    );
  });

  it('navigates to AllCardsScreen when the all cards button is pressed', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({data: {profiles: []}});

    const {getByTestId} = await render(<MainScreen />);
    await waitFor(() => expect(getByTestId('button-allCards')).toBeTruthy());

    await fireEvent.press(getByTestId('button-allCards'));

    expect(mockNavigate).toHaveBeenCalledWith('AllCardsScreen');
  });

  it('shows the matchmaker-only button for a matchmaker and navigates with onlyMine', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({data: {profiles: []}});

    const {getByTestId} = await render(<MainScreen />);
    await waitFor(() =>
      expect(getByTestId('button-matchmakerCards')).toBeTruthy(),
    );

    await fireEvent.press(getByTestId('button-matchmakerCards'));

    expect(mockNavigate).toHaveBeenCalledWith('AllCardsScreen', {
      onlyMine: true,
    });
  });

  it('hides the matchmaker-only button for a plain user', async () => {
    (getSessionRole as jest.Mock).mockResolvedValue('user');
    (api.get as jest.Mock).mockResolvedValueOnce({data: {profiles: []}});

    const {queryByTestId, getByTestId} = await render(<MainScreen />);
    await waitFor(() => expect(getByTestId('button-allCards')).toBeTruthy());

    expect(queryByTestId('button-matchmakerCards')).toBeNull();
  });

  it('navigates to the wizard when singleRegistration is pressed', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({data: {profiles: []}});

    const {getByTestId} = await render(<MainScreen />);
    await waitFor(() =>
      expect(getByTestId('button-singleRegistration')).toBeTruthy(),
    );

    await fireEvent.press(getByTestId('button-singleRegistration'));

    expect(mockNavigate).toHaveBeenCalledWith(
      'Wizard',
      expect.objectContaining({mode: 'create'}),
    );
  });

  it('navigates to ContactScreen when the contact button is pressed', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({data: {profiles: []}});

    const {getByTestId} = await render(<MainScreen />);
    await waitFor(() => expect(getByTestId('button-contact')).toBeTruthy());

    await fireEvent.press(getByTestId('button-contact'));

    expect(mockNavigate).toHaveBeenCalledWith('ContactScreen');
  });
});
