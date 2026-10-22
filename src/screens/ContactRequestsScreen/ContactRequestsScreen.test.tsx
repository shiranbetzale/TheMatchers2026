import React from 'react';
import {act, fireEvent, render, waitFor} from '@testing-library/react-native';
import ContactRequestsScreen from './ContactRequestsScreen';
import api from '../../services/api';

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useFocusEffect: (cb: () => void) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    require("react").useEffect(cb, [cb]);
  },
}));

jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {get: jest.fn(), patch: jest.fn()},
}));

const mockShowMessage = jest.fn();

jest.mock('../../utils/MessageProvider', () => ({
  ...jest.requireActual('../../utils/MessageProvider'),
  useMessage: () => ({showMessage: mockShowMessage, hideMessage: jest.fn()}),
}));

const buildRequest = (overrides: Record<string, unknown> = {}) => ({
  id: 'req-1',
  name: 'Yael Barak',
  email: 'yael@example.com',
  phone: '0521234567',
  message: 'Looking for a match.',
  status: 'new',
  ...overrides,
});

describe('ContactRequestsScreen', () => {
  afterEach(async () => {
    jest.clearAllMocks();
  });

  it('renders without crashing before the fetch resolves', async () => {
    (api.get as jest.Mock).mockReturnValueOnce(new Promise(() => {}));

    const component = await render(<ContactRequestsScreen />);

    expect(component).toBeTruthy();
  });

  it('fetches and renders contact requests with stats', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {
        requests: [
          buildRequest({id: 'req-1', status: 'new'}),
          buildRequest({id: 'req-2', status: 'handled', name: 'Moshe Cohen'}),
        ],
      },
    });

    const {getByText, getAllByText} = await render(<ContactRequestsScreen />);

    await waitFor(() => {
      expect(getByText('Yael Barak')).toBeTruthy();
    });

    expect(api.get).toHaveBeenCalledWith('/api/contact/requests');
    expect(getByText('Moshe Cohen')).toBeTruthy();
    expect(getByText('2')).toBeTruthy();
    expect(getAllByText('1').length).toBeGreaterThan(0);
  });

  it('shows the empty state when there are no requests', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({data: {requests: []}});

    const {getByText} = await render(<ContactRequestsScreen />);

    await waitFor(() => {
      expect(getByText('contactRequestsEmpty')).toBeTruthy();
    });
  });

  it('shows a missing-endpoint message on a 404 fetch error', async () => {
    (api.get as jest.Mock).mockRejectedValueOnce({response: {status: 404}});

    await render(<ContactRequestsScreen />);

    await waitFor(() => {
      expect(mockShowMessage).toHaveBeenCalledWith({
        type: 'error',
        message: 'contactRequestsEndpointMissing',
      });
    });
  });

  it('shows a generic load error message on a non-404 fetch error', async () => {
    (api.get as jest.Mock).mockRejectedValueOnce({response: {status: 500}});

    await render(<ContactRequestsScreen />);

    await waitFor(() => {
      expect(mockShowMessage).toHaveBeenCalledWith({
        type: 'error',
        message: 'contactRequestsLoadError',
      });
    });
  });

  it('marks a request as handled and shows a success message', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {requests: [buildRequest()]},
    });
    (api.patch as jest.Mock).mockResolvedValueOnce({
      data: {request: buildRequest({status: 'handled'})},
    });

    const {getByLabelText, getByText, getAllByText} = await render(
      <ContactRequestsScreen />,
    );

    await waitFor(() => {
      expect(getByText('Yael Barak')).toBeTruthy();
    });

    await act(async () => {
      await fireEvent.press(getByLabelText('markAsReadAndHandled'));
    });

    expect(api.patch).toHaveBeenCalledWith('/api/contact/requests/req-1', {
      action: 'handled',
    });
    await waitFor(() => {
      expect(mockShowMessage).toHaveBeenCalledWith({
        type: 'success',
        message: 'contactRequestMarkedHandled',
      });
    });
    expect(getAllByText('contactRequestHandled').length).toBeGreaterThan(0);
  });

  it('shows an update error message when marking a request as handled fails', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      data: {requests: [buildRequest()]},
    });
    (api.patch as jest.Mock).mockRejectedValueOnce({response: {status: 500}});

    const {getByLabelText, getByText} = await render(
      <ContactRequestsScreen />,
    );

    await waitFor(() => {
      expect(getByText('Yael Barak')).toBeTruthy();
    });

    await act(async () => {
      await fireEvent.press(getByLabelText('markAsReadAndHandled'));
    });

    await waitFor(() => {
      expect(mockShowMessage).toHaveBeenCalledWith({
        type: 'error',
        message: 'contactRequestUpdateError',
      });
    });
  });
});
