import React from 'react';
import {Text} from 'react-native';
import {render, fireEvent} from '@testing-library/react-native';
import CustomButton from './CustomButton';

describe('CustomButton', () => {
  it('renders without crashing given minimal props', async () => {
    const {toJSON} = await render(<CustomButton />);
    expect(toJSON()).toBeTruthy();
  });

  it('renders text and fires onPress', async () => {
    const onPress = jest.fn();
    const {getByText} = await render(<CustomButton text="save" onPress={onPress} />);
    await fireEvent.press(getByText('save'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders children content', async () => {
    const {getByText} = await render(
      <CustomButton>
        <Text>childContent</Text>
      </CustomButton>,
    );
    expect(getByText('childContent')).toBeTruthy();
  });

  it('renders icon content', async () => {
    const {getByTestId} = await render(
      <CustomButton icon={<Text testID="my-icon">icon</Text>} />,
    );
    expect(getByTestId('my-icon')).toBeTruthy();
  });

  it('marks the touchable as disabled when disabled is true', async () => {
    const {getByLabelText} = await render(<CustomButton text="save" disabled />);
    expect(getByLabelText('save').props.accessibilityState.disabled).toBe(true);
  });

  it('marks the touchable as disabled when isDisabled is true', async () => {
    const {getByLabelText} = await render(<CustomButton text="save" isDisabled />);
    expect(getByLabelText('save').props.accessibilityState.disabled).toBe(true);
  });

  it('is not disabled by default', async () => {
    const {getByLabelText} = await render(<CustomButton text="save" />);
    expect(getByLabelText('save').props.disabled).toBeFalsy();
  });

  it('derives testID from text prop', async () => {
    const {getByTestId} = await render(<CustomButton text="hello world" />);
    expect(getByTestId('button-hello-world')).toBeTruthy();
  });

  it('uses explicit testID when provided', async () => {
    const {getByTestId} = await render(
      <CustomButton text="hello" testID="explicit-id" />,
    );
    expect(getByTestId('explicit-id')).toBeTruthy();
  });

  it('marks accessibility state disabled correctly', async () => {
    const {getByLabelText} = await render(<CustomButton text="save" isDisabled />);
    const element = getByLabelText('save');
    expect(element.props.accessibilityState.disabled).toBe(true);
  });
});
