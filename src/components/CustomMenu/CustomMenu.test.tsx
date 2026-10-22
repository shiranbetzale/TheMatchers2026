import React from 'react';
import {render, fireEvent} from '@testing-library/react-native';
import CustomMenu from './CustomMenu';

const mockGoBack = jest.fn();
const mockCanGoBack = jest.fn(() => true);

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    goBack: mockGoBack,
    canGoBack: mockCanGoBack,
  }),
}));

describe('CustomMenu', () => {
  beforeEach(async () => {
    mockGoBack.mockClear();
    mockCanGoBack.mockClear();
    mockCanGoBack.mockReturnValue(true);
  });

  it('renders without crashing given minimal props', async () => {
    const {toJSON} = await render(<CustomMenu onPressMenu={() => {}} />);
    expect(toJSON()).toBeTruthy();
  });

  it('fires onPressMenu when the menu button is pressed', async () => {
    const onPressMenu = jest.fn();
    const {getByLabelText} = await render(<CustomMenu onPressMenu={onPressMenu} />);
    await fireEvent.press(getByLabelText('openMenu'));
    expect(onPressMenu).toHaveBeenCalledTimes(1);
  });

  it('shows the back button by default and navigates back when pressed and able', async () => {
    const {getByLabelText} = await render(<CustomMenu onPressMenu={() => {}} />);
    await fireEvent.press(getByLabelText('back'));
    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });

  it('does not navigate back when navigation cannot go back', async () => {
    mockCanGoBack.mockReturnValue(false);
    const {getByLabelText} = await render(<CustomMenu onPressMenu={() => {}} />);
    await fireEvent.press(getByLabelText('back'));
    expect(mockGoBack).not.toHaveBeenCalled();
  });

  it('hides the back button when isBackHidden is true', async () => {
    const {queryByLabelText} = await render(
      <CustomMenu onPressMenu={() => {}} isBackHidden />,
    );
    expect(queryByLabelText('back')).toBeNull();
  });
});
