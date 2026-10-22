import React from 'react';
import {act, fireEvent, render} from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import OnBoardingScreen from './OnBoardingScreen';

const mockNavigate = jest.fn();

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({navigate: mockNavigate}),
}));

describe('OnBoardingScreen', () => {
  afterEach(async () => {
    jest.clearAllMocks();
  });

  it('renders the first onboarding slide', async () => {
    const {getByTestId} = await render(<OnBoardingScreen />);
    expect(getByTestId('button-skip')).toBeTruthy();
  });

  it('navigates to Login when Skip is pressed', async () => {
    const {getByTestId} = await render(<OnBoardingScreen />);

    await act(async () => {
      await fireEvent.press(getByTestId('button-skip'));
    });

    expect(mockNavigate).toHaveBeenCalledWith('Login');
  });

  it('still navigates to Login when AsyncStorage.setItem rejects (regression guard)', async () => {
    const setItemSpy = jest
      .spyOn(AsyncStorage, 'setItem')
      .mockRejectedValueOnce(new Error('storage full'));
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    const {getByTestId} = await render(<OnBoardingScreen />);

    await act(async () => {
      await fireEvent.press(getByTestId('button-skip'));
    });

    expect(setItemSpy).toHaveBeenCalledWith('hasSeenOnboarding', 'true');
    expect(mockNavigate).toHaveBeenCalledWith('Login');

    setItemSpy.mockRestore();
    warnSpy.mockRestore();
  });
});
