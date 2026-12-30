import React from 'react';
import {TextInput} from 'react-native';
import {act, fireEvent, render} from '@testing-library/react-native';
import RegisterUserScreen from './RegisterUserScreen';
import api from '../../services/api';
import {getAllByType} from '../../testUtils/hostQueries';

const mockShowMessage = jest.fn();

jest.mock('../../utils/MessageProvider', () => ({
  useMessage: () => ({showMessage: mockShowMessage, hideMessage: jest.fn()}),
}));

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useFocusEffect: (cb: () => void) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    require('react').useEffect(cb, [cb]);
  },
}));

jest.mock('../../services/api', () => ({
  post: jest.fn(),
}));

const buildNavigation = () => ({navigate: jest.fn()});

const fillValidForm = async () => {
  const inputs = getAllByType(TextInput);
  await fireEvent.changeText(inputs[0], 'Israel Israeli');
  await fireEvent.changeText(inputs[1], '0501234567');
  await fireEvent.changeText(inputs[2], 'israel@example.com');
  await fireEvent.changeText(inputs[3], 'secret123');
};

describe('RegisterUserScreen', () => {
  afterEach(async () => {
    jest.clearAllMocks();
  });

  it('renders the registration form fields', async () => {
    const {getByTestId} = await render(
      <RegisterUserScreen navigation={buildNavigation() as any} />,
    );

    expect(getByTestId('input-fullName')).toBeTruthy();
    expect(getByTestId('input-mobile')).toBeTruthy();
    expect(getByTestId('input-email')).toBeTruthy();
  });

  it('shows a validation error and skips the API call when required fields are missing', async () => {
    const {getByTestId} = await render(
      <RegisterUserScreen navigation={buildNavigation() as any} />,
    );

    await act(async () => {
      await fireEvent.press(getByTestId('button-registerUser'));
    });

    expect(mockShowMessage).toHaveBeenCalledWith(
      expect.objectContaining({type: 'error'}),
    );
    expect(api.post).not.toHaveBeenCalled();
  });

  it('registers the user and navigates to UsersList on success', async () => {
    (api.post as jest.Mock).mockResolvedValueOnce({data: {}});
    const navigation = buildNavigation();

    const {getByTestId} = await render(
      <RegisterUserScreen navigation={navigation as any} />,
    );

    await fillValidForm();

    await act(async () => {
      await fireEvent.press(getByTestId('button-registerUser'));
    });

    expect(api.post).toHaveBeenCalledWith('/api/users/register', {
      fullName: 'Israel Israeli',
      phone: '0501234567',
      email: 'israel@example.com',
      gender: 'female',
      password: 'secret123',
    });
    expect(navigation.navigate).toHaveBeenCalledWith('UsersList');
  });

  it('shows a server error message when the API call fails and does not navigate', async () => {
    (api.post as jest.Mock).mockRejectedValueOnce({
      response: {data: {message: 'Phone already exists'}},
    });
    const navigation = buildNavigation();

    const {getByTestId} = await render(
      <RegisterUserScreen navigation={navigation as any} />,
    );

    await fillValidForm();

    await act(async () => {
      await fireEvent.press(getByTestId('button-registerUser'));
    });

    expect(mockShowMessage).toHaveBeenCalledWith({
      type: 'error',
      message: 'Phone already exists',
    });
    expect(navigation.navigate).not.toHaveBeenCalled();
  });

  it('does not show a server-side message for a 500 response', async () => {
    (api.post as jest.Mock).mockRejectedValueOnce({
      response: {
        status: 500,
        data: {
          error: 'server_error',
          message: 'An unexpected server error occurred. Please try again.',
          requestId: 'req-1',
        },
      },
    });
    const navigation = buildNavigation();

    const {getByTestId} = await render(
      <RegisterUserScreen navigation={navigation as any} />,
    );

    await fillValidForm();

    await act(async () => {
      await fireEvent.press(getByTestId('button-registerUser'));
    });

    expect(mockShowMessage).toHaveBeenCalledWith({
      type: 'error',
      message: 'errorServer',
    });
    expect(navigation.navigate).not.toHaveBeenCalled();
  });
});
