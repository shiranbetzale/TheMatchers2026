import React from 'react';
import {render, fireEvent} from '@testing-library/react-native';
import CustomCheckBox from './CustomCheckBox';

const options = [
  {id: 1, name: 'status', label: 'singleStatus'},
  {id: 2, name: 'status', label: 'widowedStatus'},
  {id: 3, name: 'status', label: 'divorcedStatus'},
];

describe('CustomCheckBox', () => {
  it('renders without crashing given minimal props', async () => {
    const {getByText} = await render(
      <CustomCheckBox text="statusLabel" options={options} />,
    );
    expect(getByText('statusLabel')).toBeTruthy();
  });

  it('renders every option', async () => {
    const {getByText} = await render(
      <CustomCheckBox text="statusLabel" options={options} />,
    );
    options.forEach(option => {
      expect(getByText(option.label)).toBeTruthy();
    });
  });

  it('marks options included in value as selected', async () => {
    const {getByLabelText} = await render(
      <CustomCheckBox text="statusLabel" options={options} value={['1']} />,
    );
    expect(
      getByLabelText('singleStatus').props.accessibilityState.checked,
    ).toBe(true);
    expect(
      getByLabelText('widowedStatus').props.accessibilityState.checked,
    ).toBe(false);
  });

  it('fires onChange with the pressed option and next selection value', async () => {
    const onChange = jest.fn();
    const {getByLabelText} = await render(
      <CustomCheckBox text="statusLabel" options={options} onChange={onChange} />,
    );
    await fireEvent.press(getByLabelText('widowedStatus'));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({id: 2, label: 'widowedStatus'}),
      true,
    );
  });

  it('disables interaction when isEditable is false', async () => {
    const onChange = jest.fn();
    const {getByLabelText} = await render(
      <CustomCheckBox
        text="statusLabel"
        options={options}
        isEditable={false}
        onChange={onChange}
      />,
    );
    await fireEvent.press(getByLabelText('singleStatus'));
    expect(onChange).not.toHaveBeenCalled();
  });
});
