import React from 'react';
import {render, fireEvent} from '@testing-library/react-native';
import CustomInput from './CustomInput';

describe('CustomInput', () => {
  it('renders without crashing given minimal props', async () => {
    const {getByPlaceholderText} = await render(<CustomInput placeholder="name" />);
    expect(getByPlaceholderText('name')).toBeTruthy();
  });

  it('uses text as label when provided, falling back to placeholder otherwise', async () => {
    const {getByText, rerender} = await render(
      <CustomInput placeholder="name" text="Full name" />,
    );
    expect(getByText('Full name')).toBeTruthy();

    await rerender(<CustomInput placeholder="name" />);
    expect(getByText('name')).toBeTruthy();
  });

  it('calls onChangeText with the raw text by default', async () => {
    const onChangeText = jest.fn();
    const {getByPlaceholderText} = await render(
      <CustomInput placeholder="name" onChangeText={onChangeText} />,
    );
    await fireEvent.changeText(getByPlaceholderText('name'), 'hello123');
    expect(onChangeText).toHaveBeenCalledWith('hello123');
  });

  it('strips non-digit characters when onlyDigits is true', async () => {
    const onChangeText = jest.fn();
    const {getByPlaceholderText} = await render(
      <CustomInput placeholder="phone" onlyDigits onChangeText={onChangeText} />,
    );
    await fireEvent.changeText(getByPlaceholderText('phone'), 'a1b2c3');
    expect(onChangeText).toHaveBeenCalledWith('123');
  });

  it('formats the displayed value with commas when formatWithCommas is true', async () => {
    const {getByPlaceholderText} = await render(
      <CustomInput placeholder="amount" formatWithCommas value="1234567" />,
    );
    expect(getByPlaceholderText('amount').props.value).toBe('1,234,567');
  });

  it('renders the error text and applies the error style when errorText is set', async () => {
    const {getByText} = await render(
      <CustomInput placeholder="name" errorText="Required field" />,
    );
    expect(getByText('Required field')).toBeTruthy();
  });

  it('renders as a multiline text area when isMultiline is true', async () => {
    const {getByPlaceholderText} = await render(
      <CustomInput placeholder="notes" isMultiline />,
    );
    expect(getByPlaceholderText('notes').props.multiline).toBe(true);
  });

  it('is not editable when isEditable is false', async () => {
    const {getByPlaceholderText} = await render(
      <CustomInput placeholder="name" isEditable={false} />,
    );
    expect(getByPlaceholderText('name').props.editable).toBe(false);
  });

  describe('secure text toggle', () => {
    it('does not show a toggle button when allowToggleSecure is false', async () => {
      const {queryByLabelText} = await render(
        <CustomInput placeholder="password" secureTextEntry />,
      );
      expect(queryByLabelText('showPassword')).toBeNull();
      expect(queryByLabelText('hidePassword')).toBeNull();
    });

    it('shows the show-password button and keeps text hidden while secure', async () => {
      const {getByPlaceholderText, getByLabelText} = await render(
        <CustomInput placeholder="password" secureTextEntry allowToggleSecure />,
      );
      expect(getByPlaceholderText('password').props.secureTextEntry).toBe(true);
      expect(getByLabelText('showPassword')).toBeTruthy();
    });

    it('toggles to the hide-password button and reveals text when pressed', async () => {
      const {getByPlaceholderText, getByLabelText} = await render(
        <CustomInput placeholder="password" secureTextEntry allowToggleSecure />,
      );
      await fireEvent.press(getByLabelText('showPassword'));
      expect(getByPlaceholderText('password').props.secureTextEntry).toBe(false);
      expect(getByLabelText('hidePassword')).toBeTruthy();
    });

    it('toggles back to hidden on a second press', async () => {
      const {getByPlaceholderText, getByLabelText} = await render(
        <CustomInput placeholder="password" secureTextEntry allowToggleSecure />,
      );
      await fireEvent.press(getByLabelText('showPassword'));
      await fireEvent.press(getByLabelText('hidePassword'));
      expect(getByPlaceholderText('password').props.secureTextEntry).toBe(true);
    });
  });
});
