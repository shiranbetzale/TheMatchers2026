import React from 'react';
import {render, fireEvent} from '@testing-library/react-native';
import CustomSingleCheckBox from './CustomSingleCheckBox';

const baseOption = {id: 1, name: 'status', label: 'singleStatus'};

describe('CustomSingleCheckBox', () => {
  it('renders without crashing given minimal props', async () => {
    const {getByText} = await render(<CustomSingleCheckBox {...baseOption} />);
    expect(getByText('singleStatus')).toBeTruthy();
  });

  it('renders unchecked by default', async () => {
    const {getByLabelText} = await render(<CustomSingleCheckBox {...baseOption} />);
    expect(getByLabelText('singleStatus').props.accessibilityState.checked).toBe(
      false,
    );
  });

  it('renders checked when isSelected is true', async () => {
    const {getByLabelText} = await render(
      <CustomSingleCheckBox {...baseOption} isSelected />,
    );
    expect(getByLabelText('singleStatus').props.accessibilityState.checked).toBe(
      true,
    );
  });

  it('toggles selection and fires onChange when pressed', async () => {
    const onChange = jest.fn();
    const {getByLabelText} = await render(
      <CustomSingleCheckBox {...baseOption} onChange={onChange} />,
    );
    await fireEvent.press(getByLabelText('singleStatus'));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({id: 1, label: 'singleStatus'}),
      true,
    );
    expect(getByLabelText('singleStatus').props.accessibilityState.checked).toBe(
      true,
    );
  });

  it('does not toggle or fire onChange when isEditable is false', async () => {
    const onChange = jest.fn();
    const {getByLabelText} = await render(
      <CustomSingleCheckBox {...baseOption} isEditable={false} onChange={onChange} />,
    );
    await fireEvent.press(getByLabelText('singleStatus'));
    expect(onChange).not.toHaveBeenCalled();
    expect(getByLabelText('singleStatus').props.accessibilityState.disabled).toBe(
      true,
    );
  });

  it('resyncs selection state when initialIsSelected prop changes', async () => {
    const {getByLabelText, rerender} = await render(
      <CustomSingleCheckBox {...baseOption} isSelected={false} />,
    );
    expect(getByLabelText('singleStatus').props.accessibilityState.checked).toBe(
      false,
    );

    await rerender(<CustomSingleCheckBox {...baseOption} isSelected />);
    expect(getByLabelText('singleStatus').props.accessibilityState.checked).toBe(
      true,
    );
  });
});
