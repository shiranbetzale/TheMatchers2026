import React from 'react';
import {act, render, waitFor} from '@testing-library/react-native';
import MatchCardsScreen from './MatchCardsScreen';
import api from '../../services/api';
import {getSessionRole, getSessionUser} from '../../services/session';

const mockNavigate = jest.fn();
let mockRouteParams: Record<string, unknown> | undefined;

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({navigate: mockNavigate}),
  useFocusEffect: (cb: () => void) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    require("react").useEffect(cb, [cb]);
  },
  useRoute: () => ({params: mockRouteParams}),
}));

jest.mock('../../services/api', () => ({
  get: jest.fn(),
  put: jest.fn(),
  post: jest.fn(),
}));

jest.mock('../../services/session', () => ({
  getSessionRole: jest.fn(),
  getSessionUser: jest.fn(),
}));

const mockEmptyProfileEndpoints = () => {
  (api.get as jest.Mock).mockImplementation((url: string) => {
    if (url === '/api/profiles') return Promise.resolve({data: {profiles: []}});
    if (url === '/api/users/matchmakers')
      return Promise.resolve({data: {users: []}});
    if (url === '/api/matches') return Promise.resolve({data: {matches: []}});
    return Promise.resolve({data: {}});
  });
};

describe('MatchCardsScreen', () => {
  afterEach(async () => {
    jest.clearAllMocks();
    mockRouteParams = undefined;
  });

  it('renders the default candidate card while matches are loading', async () => {
    (getSessionRole as jest.Mock).mockResolvedValueOnce('admin');
    (getSessionUser as jest.Mock).mockResolvedValueOnce({
      id: 'admin1',
      role: 'admin',
      phone: '0500000000',
    });
    mockEmptyProfileEndpoints();

    const {findByText} = await render(<MatchCardsScreen />);

    expect(await findByText('XXX')).toBeTruthy();
  });

  it('fetches matches and renders an eligible opposite-gender profile', async () => {
    (getSessionRole as jest.Mock).mockResolvedValueOnce('admin');
    (getSessionUser as jest.Mock).mockResolvedValueOnce({
      id: 'admin1',
      role: 'admin',
      phone: '0500000000',
    });
    // A candidate without age/height ranges is compatible with nobody.
    mockRouteParams = {
      card: {
        name: 'Dana Cohen',
        gender: 'female',
        age: 30,
        height: '1.65',
        matchRangeAges: [25, 40],
        matchRangeHeights: [160, 190],
        phone: '0511111111',
        images: [],
      },
    };
    (api.get as jest.Mock).mockImplementation((url: string) => {
      if (url === '/api/profiles') {
        return Promise.resolve({
          data: {
            profiles: [
              {
                _id: 'm1',
                fullName: 'Yossi Levi',
                phone: '0522222222',
                gender: 'male',
                age: 34,
                height: '1.78',
              },
            ],
          },
        });
      }
      if (url === '/api/users/matchmakers')
        return Promise.resolve({data: {users: []}});
      if (url === '/api/matches') return Promise.resolve({data: {matches: []}});
      return Promise.resolve({data: {}});
    });

    const {findByText} = await render(<MatchCardsScreen />);

    expect(await findByText('Yossi Levi')).toBeTruthy();
    expect(await findByText('23%')).toBeTruthy();
  });

  it('shows an error instead of claiming there are no matches on failure', async () => {
    (getSessionRole as jest.Mock).mockResolvedValueOnce('admin');
    (getSessionUser as jest.Mock).mockResolvedValueOnce({id: 'admin1'});
    mockEmptyProfileEndpoints();
    (api.get as jest.Mock).mockRejectedValueOnce(new Error('offline'));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const {findByText} = await render(<MatchCardsScreen />);
      const message = /matchesLoadError|לא ניתן לטעון את ההתאמות|Matches could not be loaded/;
      expect(await findByText(message)).toBeTruthy();
    } finally {
      warn.mockRestore();
    }
  });

  it('does not crash when getSessionRole/getSessionUser reject (regression guard)', async () => {
    (getSessionRole as jest.Mock).mockRejectedValueOnce(
      new Error('role unavailable'),
    );
    (getSessionUser as jest.Mock).mockRejectedValueOnce(
      new Error('user unavailable'),
    );
    mockEmptyProfileEndpoints();
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    let component;
    await act(async () => {
      component = await render(<MatchCardsScreen />);
    });

    await waitFor(() => {
      expect(component!.getByText('XXX')).toBeTruthy();
    });

    warnSpy.mockRestore();
  });
});
