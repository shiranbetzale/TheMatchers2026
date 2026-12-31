import React from 'react';
import {TextInput} from 'react-native';
import {fireEvent, render} from '@testing-library/react-native';
import CustomRange from './CustomRange';
import {getAllByType, getByType} from '../../testUtils/hostQueries';

describe('CustomRange', () => {
  it('renders without crashing with minimal props', async () => {
    const {getByText} = await render(
      <CustomRange minRange={0} maxRange={10} step={1} text="range" />,
    );
    expect(getByText('range')).toBeTruthy();
  });

  it('shows default min/max stepper values when no value prop is given', async () => {
    await render(
      <CustomRange minRange={0} maxRange={10} step={1} text="range" />,
    );
    const inputs = getAllByType(TextInput);
    expect(inputs[0].props.value).toBe('0');
    expect(inputs[1].props.value).toBe('10');
  });

  it('shows stepper values from the value prop', async () => {
    await render(
      <CustomRange
        minRange={0}
        maxRange={10}
        step={1}
        text="range"
        value={[2, 8]}
      />,
    );
    const inputs = getAllByType(TextInput);
    expect(inputs[0].props.value).toBe('2');
    expect(inputs[1].props.value).toBe('8');
  });

  it('calls onChange when the slider reports new values', async () => {
    const onChange = jest.fn();
    await render(
      <CustomRange
        minRange={0}
        maxRange={10}
        step={1}
        text="range"
        value={[2, 8]}
        onChange={onChange}
      />,
    );
    const slider = getByType('MultiSlider');
    await fireEvent(slider, 'onValuesChangeFinish', [3, 7]);
    expect(onChange).toHaveBeenCalledWith([3, 7]);
  });

  it('resyncs stepper values when the value prop changes', async () => {
    const {rerender} = await render(
      <CustomRange
        minRange={0}
        maxRange={10}
        step={1}
        text="range"
        value={[2, 8]}
      />,
    );
    await rerender(
      <CustomRange
        minRange={0}
        maxRange={10}
        step={1}
        text="range"
        value={[4, 6]}
      />,
    );
    const inputs = getAllByType(TextInput);
    expect(inputs[0].props.value).toBe('4');
    expect(inputs[1].props.value).toBe('6');
  });

  it('commits the min input value back to the range value on blur after clearing', async () => {
    await render(
      <CustomRange
        minRange={0}
        maxRange={10}
        step={1}
        text="range"
        value={[2, 8]}
      />,
    );
    const minInput = getAllByType(TextInput)[0];
    await fireEvent.changeText(minInput, '');
    expect(getAllByType(TextInput)[0].props.value).toBe('');
    await fireEvent(minInput, 'blur');
    expect(getAllByType(TextInput)[0].props.value).toBe('2');
  });

  it('commits the max input value back to the range value on blur after clearing', async () => {
    await render(
      <CustomRange
        minRange={0}
        maxRange={10}
        step={1}
        text="range"
        value={[2, 8]}
      />,
    );
    const maxInput = getAllByType(TextInput)[1];
    await fireEvent.changeText(maxInput, '');
    expect(getAllByType(TextInput)[1].props.value).toBe('');
    await fireEvent(maxInput, 'blur');
    expect(getAllByType(TextInput)[1].props.value).toBe('8');
  });

  it('updates and reports the min value when digits are typed', async () => {
    const onChange = jest.fn();
    await render(
      <CustomRange
        minRange={0}
        maxRange={10}
        step={1}
        text="range"
        value={[2, 8]}
        onChange={onChange}
      />,
    );
    const minInput = getAllByType(TextInput)[0];
    await fireEvent.changeText(minInput, '3');
    expect(onChange).toHaveBeenCalledWith([3, 8]);
  });

  it('updates and reports the max value when digits are typed', async () => {
    const onChange = jest.fn();
    await render(
      <CustomRange
        minRange={0}
        maxRange={10}
        step={1}
        text="range"
        value={[2, 8]}
        onChange={onChange}
      />,
    );
    const maxInput = getAllByType(TextInput)[1];
    await fireEvent.changeText(maxInput, '9');
    expect(onChange).toHaveBeenCalledWith([2, 9]);
  });

  it('returns to the full range once the value is emptied', async () => {
    const range = {minRange: 0, maxRange: 10, step: 1, text: 'range'};
    const {rerender} = await render(<CustomRange {...range} value={[2, 8]} />);

    await rerender(<CustomRange {...range} />);

    expect(getAllByType(TextInput).map(input => input.props.value)).toEqual([
      '0',
      '10',
    ]);
  });

  it('lets a multi-digit number be typed one digit at a time', async () => {
    const onChange = jest.fn();
    await render(
      <CustomRange
        minRange={18}
        maxRange={90}
        step={1}
        text="range"
        value={[20, 40]}
        onChange={onChange}
      />,
    );

    await fireEvent.changeText(getAllByType(TextInput)[0], '2');
    expect(getAllByType(TextInput)[0].props.value).toBe('2');
    expect(onChange).not.toHaveBeenCalled();

    await fireEvent.changeText(getAllByType(TextInput)[0], '25');
    expect(onChange).toHaveBeenCalledWith([25, 40]);
  });

  it('clamps an out of bounds number once the input is left', async () => {
    const onChange = jest.fn();
    await render(
      <CustomRange
        minRange={18}
        maxRange={90}
        step={1}
        text="range"
        value={[20, 40]}
        onChange={onChange}
      />,
    );

    await fireEvent.changeText(getAllByType(TextInput)[1], '99');
    await fireEvent(getAllByType(TextInput)[1], 'blur');

    expect(onChange).toHaveBeenCalledWith([20, 90]);
    expect(getAllByType(TextInput)[1].props.value).toBe('90');
  });
});
