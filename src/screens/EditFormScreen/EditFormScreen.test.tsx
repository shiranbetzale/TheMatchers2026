import React from 'react';
import {fireEvent, render, waitFor, screen} from '@testing-library/react-native';
import EditFormScreen from './EditFormScreen';
import api from '../../services/api';

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
const mockSetOptions = jest.fn();
const mockCanGoBack = jest.fn(() => false);
let mockRouteParams: Record<string, unknown> = {};

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: mockGoBack,
    setOptions: mockSetOptions,
    canGoBack: mockCanGoBack,
  }),
  useRoute: () => ({params: mockRouteParams}),
}));

const mockShowMessage = jest.fn();

jest.mock('../../utils/MessageProvider', () => ({
  ...jest.requireActual('../../utils/MessageProvider'),
  useMessage: () => ({showMessage: mockShowMessage, hideMessage: jest.fn()}),
}));

jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    put: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}));

const mockApiGet = (profiles: unknown[] = [], users: unknown[] = []) => {
  (api.get as jest.Mock).mockImplementation((url: string) => {
    if (url === '/api/profiles') {
      return Promise.resolve({data: {profiles}});
    }
    if (url === '/api/users/matchmakers') {
      return Promise.resolve({data: {users}});
    }
    return Promise.resolve({data: {}});
  });
};

const buildCard = (overrides: Record<string, unknown> = {}) => ({
  profileId: 'candidate-1',
  name: 'Candidate One',
  gender: '',
  age: 25,
  height: '',
  status: '',
  numOfChildren: 0,
  phone: '0500000001',
  images: [],
  matcherPhone: '',
  ...overrides,
});

const pressSaveButton = async () => {
  const saveButton = screen.getAllByRole('button')[0];
  await fireEvent.press(saveButton);
};

const fillName = async () => {
  await fireEvent.changeText(
    screen.getByPlaceholderText('שם פרטי:'),
    'Candidate',
  );
  await fireEvent.changeText(
    screen.getByPlaceholderText('שם משפחה:'),
    'One',
  );
};

describe('EditFormScreen', () => {
  beforeEach(async () => {
    mockRouteParams = {};
    mockApiGet([], []);
    (api.put as jest.Mock).mockResolvedValue({data: {}});
  });

  afterEach(async () => {
    jest.clearAllMocks();
  });

  it('loads profiles and matchmakers on mount', async () => {
    mockRouteParams = {card: buildCard()};
    mockApiGet([], []);

    const {getByText} = await render(<EditFormScreen />);

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/api/profiles');
    });
    expect(api.get).toHaveBeenCalledWith('/api/users/matchmakers');
    expect(getByText('relationshipStatus')).toBeTruthy();
  });

  it('saves profile changes and shows a success message', async () => {
    mockRouteParams = {card: buildCard()};
    mockApiGet([], []);

    await render(<EditFormScreen />);

    await waitFor(() => expect(api.get).toHaveBeenCalledWith('/api/profiles'));

    await fillName();
    await pressSaveButton();

    await waitFor(() => expect(api.put).toHaveBeenCalled());

    expect(api.put).toHaveBeenCalledWith(
      '/api/profiles/candidate-1',
      expect.objectContaining({
        fullName: 'Candidate One',
        relationshipStatus: undefined,
        partnerName: '',
        partnerOutsideApp: false,
      }),
    );
    expect(mockShowMessage).toHaveBeenCalledWith({
      type: 'success',
      message: 'saveChangesSuccess',
    });
  });

  it('shows an error message when saving fails', async () => {
    mockRouteParams = {card: buildCard()};
    mockApiGet([], []);
    (api.put as jest.Mock).mockRejectedValue(new Error('network down'));
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await render(<EditFormScreen />);

    await waitFor(() => expect(api.get).toHaveBeenCalledWith('/api/profiles'));

    await fillName();
    await pressSaveButton();

    await waitFor(() => expect(api.put).toHaveBeenCalled());
    await waitFor(() =>
      expect(mockShowMessage).toHaveBeenCalledWith({
        type: 'error',
        message: 'saveChangesError',
      }),
    );
    expect(mockGoBack).not.toHaveBeenCalled();

    warnSpy.mockRestore();
  });

  it('treats a partner stored only under "name" (no fullName) as an existing in-app profile', async () => {
    mockRouteParams = {card: buildCard()};
    mockApiGet(
      [
        {
          _id: 'partner-1',
          name: 'Partner Only Name',
          phone: '0509999999',
          relationshipStatus: '',
        },
      ],
      [],
    );

    const {getByText, getByPlaceholderText} = await render(
      <EditFormScreen />,
    );

    await waitFor(() => expect(api.get).toHaveBeenCalledWith('/api/profiles'));

    await fireEvent.press(getByText('marriedStatus'));

    await fireEvent.changeText(
      getByPlaceholderText('partnerSearchPlaceholder'),
      'Partner Only Name',
    );

    await fillName();
    await pressSaveButton();

    await waitFor(() => expect(api.put).toHaveBeenCalled());

    expect(api.put).toHaveBeenCalledWith(
      '/api/profiles/candidate-1',
      expect.objectContaining({
        relationshipStatus: 'married',
        partnerName: 'Partner Only Name',
        partnerProfileId: 'partner-1',
        partnerOutsideApp: false,
      }),
    );
  });

  it('does not save a name that was edited into only one part', async () => {
    mockRouteParams = {card: buildCard()};

    await render(<EditFormScreen />);
    await waitFor(() => expect(api.get).toHaveBeenCalledWith('/api/profiles'));
    await fireEvent.changeText(
      screen.getByPlaceholderText('שם פרטי:'),
      'Candidate',
    );
    await pressSaveButton();

    expect(api.put).not.toHaveBeenCalled();
    expect(mockShowMessage).toHaveBeenCalledWith({
      type: 'error',
      message: 'errorRequiredFields',
    });
  });
});
