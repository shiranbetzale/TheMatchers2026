import React from 'react';
import {act, fireEvent, render, waitFor} from '@testing-library/react-native';
import ContactScreen from './ContactScreen';
import api from '../../services/api';
import {getSessionUser} from '../../services/session';

const mockShowMessage = jest.fn();

jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {post: jest.fn()},
}));

jest.mock('../../services/session', () => ({
  getSessionUser: jest.fn(),
}));

jest.mock('../../utils/MessageProvider', () => ({
  ...jest.requireActual('../../utils/MessageProvider'),
  useMessage: () => ({showMessage: mockShowMessage, hideMessage: jest.fn()}),
}));

const fillValidForm = async (getByTestId: (id: string) => any) => {
  await fireEvent.changeText(getByTestId('input-fullName'), 'Dana Levi');
  await fireEvent.changeText(getByTestId('input-email'), 'dana@example.com');
  await fireEvent.changeText(getByTestId('input-phoneNumber'), '0501234567');
  await fireEvent.changeText(getByTestId('input-contactMessage'), 'Hello there');
};

describe('ContactScreen', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    (getSessionUser as jest.Mock).mockResolvedValue(null);
  });

  it('renders the contact form with empty fields by default', async () => {
    const {getByTestId} = await render(<ContactScreen />);

    await waitFor(() => expect(getSessionUser).toHaveBeenCalled());
    expect(getByTestId('input-fullName').props.value).toBe('');
    expect(getByTestId('input-email').props.value).toBe('');
    expect(getByTestId('input-phoneNumber').props.value).toBe('');
  }, 20000);

  it('prefills fields from a matchmaker session and normalizes the phone', async () => {
    (getSessionUser as jest.Mock).mockResolvedValue({
      role: 'matchmaker',
      name: 'Dana Levi',
      email: 'dana@example.com',
      phone: '972501234567',
    });

    const {getByTestId} = await render(<ContactScreen />);

    await waitFor(() =>
      expect(getByTestId('input-fullName').props.value).toBe('Dana Levi'),
    );
    expect(getByTestId('input-phoneNumber').props.value).toBe('0501234567');
  });

  it('does not prefill fields for a plain user session', async () => {
    (getSessionUser as jest.Mock).mockResolvedValue({
      role: 'user',
      name: 'Regular User',
    });

    const {getByTestId} = await render(<ContactScreen />);

    await waitFor(() => expect(getSessionUser).toHaveBeenCalled());
    expect(getByTestId('input-fullName').props.value).toBe('');
  });

  it('shows a validation error when required fields are missing', async () => {
    const {getByTestId} = await render(<ContactScreen />);
    await waitFor(() => expect(getSessionUser).toHaveBeenCalled());

    await act(async () => {
      await fireEvent.press(getByTestId('button-send'));
    });

    expect(mockShowMessage).toHaveBeenCalledWith({
      type: 'error',
      message: 'errorRequiredFields',
    });
    expect(api.post).not.toHaveBeenCalled();
  });

  it('shows a validation error for an invalid email', async () => {
    const {getByTestId} = await render(<ContactScreen />);
    await waitFor(() => expect(getSessionUser).toHaveBeenCalled());

    await fireEvent.changeText(getByTestId('input-fullName'), 'Dana Levi');
    await fireEvent.changeText(getByTestId('input-email'), 'not-an-email');
    await fireEvent.changeText(getByTestId('input-contactMessage'), 'Hello there');

    await act(async () => {
      await fireEvent.press(getByTestId('button-send'));
    });

    expect(mockShowMessage).toHaveBeenCalledWith({
      type: 'error',
      message: 'invalidEmail',
    });
    expect(api.post).not.toHaveBeenCalled();
  });

  it('shows a validation error for an invalid phone number', async () => {
    const {getByTestId} = await render(<ContactScreen />);
    await waitFor(() => expect(getSessionUser).toHaveBeenCalled());

    await fireEvent.changeText(getByTestId('input-fullName'), 'Dana Levi');
    await fireEvent.changeText(getByTestId('input-email'), 'dana@example.com');
    await fireEvent.changeText(getByTestId('input-phoneNumber'), '123');
    await fireEvent.changeText(getByTestId('input-contactMessage'), 'Hello there');

    await act(async () => {
      await fireEvent.press(getByTestId('button-send'));
    });

    expect(mockShowMessage).toHaveBeenCalledWith({
      type: 'error',
      message: 'invalidPhone',
    });
    expect(api.post).not.toHaveBeenCalled();
  });

  it('submits the form, shows a success message and resets the form', async () => {
    (api.post as jest.Mock).mockResolvedValue({data: {ok: true}});
    const {getByTestId} = await render(<ContactScreen />);
    await waitFor(() => expect(getSessionUser).toHaveBeenCalled());

    await fillValidForm(getByTestId);

    await act(async () => {
      await fireEvent.press(getByTestId('button-send'));
    });

    expect(api.post).toHaveBeenCalledWith('/api/contact', {
      name: 'Dana Levi',
      email: 'dana@example.com',
      phone: '0501234567',
      message: 'Hello there',
    });
    expect(mockShowMessage).toHaveBeenCalledWith({
      type: 'success',
      message: 'contactSent',
    });
    expect(getByTestId('input-fullName').props.value).toBe('');
  });

  it('shows the server error message when the request fails', async () => {
    (api.post as jest.Mock).mockRejectedValue({
      message: 'Network Error',
      response: {data: {message: 'Custom server error'}},
    });
    const {getByTestId} = await render(<ContactScreen />);
    await waitFor(() => expect(getSessionUser).toHaveBeenCalled());

    await fillValidForm(getByTestId);

    await act(async () => {
      await fireEvent.press(getByTestId('button-send'));
    });

    expect(mockShowMessage).toHaveBeenCalledWith({
      type: 'error',
      message: 'Custom server error',
    });
  });

  it('falls back to a generic error message when the server gives none', async () => {
    (api.post as jest.Mock).mockRejectedValue({message: 'Network Error'});
    const {getByTestId} = await render(<ContactScreen />);
    await waitFor(() => expect(getSessionUser).toHaveBeenCalled());

    await fillValidForm(getByTestId);

    await act(async () => {
      await fireEvent.press(getByTestId('button-send'));
    });

    expect(mockShowMessage).toHaveBeenCalledWith({
      type: 'error',
      message: 'Network Error',
    });
  });
});
