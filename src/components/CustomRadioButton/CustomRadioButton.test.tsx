import React from 'react';
import {render, fireEvent} from '@testing-library/react-native';
import CustomRadioButton from './CustomRadioButton';
import {Option} from '../../utils/FormFields.type';

const radiosArray: Option[] = [
  {id: 1, name: 'gender', label: 'male'},
  {id: 2, name: 'gender', label: 'female'},
];

describe('CustomRadioButton', () => {
  it('renders without crashing with minimal props', async () => {
    const {getByText} = await render(
      <CustomRadioButton
        radiosArray={radiosArray}
        text="gender"
        onSelect={() => {}}
      />,
    );
    expect(getByText('male')).toBeTruthy();
    expect(getByText('female')).toBeTruthy();
  });

  it('defaults to the first option when no value matches', async () => {
    const {getByLabelText} = await render(
      <CustomRadioButton
        radiosArray={radiosArray}
        text="gender"
        onSelect={() => {}}
      />,
    );
    expect(getByLabelText('male').props.accessibilityState.checked).toBe(true);
    expect(getByLabelText('female').props.accessibilityState.checked).toBe(
      false,
    );
  });

  it('selects the option matching the value prop', async () => {
    const {getByLabelText} = await render(
      <CustomRadioButton
        radiosArray={radiosArray}
        text="gender"
        value="female"
        onSelect={() => {}}
      />,
    );
    expect(getByLabelText('female').props.accessibilityState.checked).toBe(
      true,
    );
  });

  it('calls onSelect with the pressed option', async () => {
    const onSelect = jest.fn();
    const {getByLabelText} = await render(
      <CustomRadioButton
        radiosArray={radiosArray}
        text="gender"
        onSelect={onSelect}
      />,
    );
    await fireEvent.press(getByLabelText('female'));
    expect(onSelect).toHaveBeenCalledWith(radiosArray[1]);
  });

  it('does not select or call onSelect when isEditable is false', async () => {
    const onSelect = jest.fn();
    const {getByLabelText} = await render(
      <CustomRadioButton
        radiosArray={radiosArray}
        text="gender"
        isEditable={false}
        onSelect={onSelect}
      />,
    );
    await fireEvent.press(getByLabelText('female'));
    expect(onSelect).not.toHaveBeenCalled();
    expect(getByLabelText('female').props.accessibilityState.checked).toBe(
      false,
    );
  });

  it('selects nothing for a saved card without a value', async () => {
    const {getByLabelText, rerender} = await render(
      <CustomRadioButton
        radiosArray={radiosArray}
        text="gender"
        value="female"
        onSelect={() => {}}
      />,
    );

    await rerender(
      <CustomRadioButton
        radiosArray={radiosArray}
        text="gender"
        value=""
        onSelect={() => {}}
      />,
    );

    ['male', 'female'].forEach(label =>
      expect(getByLabelText(label).props.accessibilityState.checked).toBe(
        false,
      ),
    );
  });
});
