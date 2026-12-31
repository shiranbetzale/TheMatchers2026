import React from 'react';
import {render, fireEvent} from '@testing-library/react-native';
import CustomDatePicker from './CustomDatePicker';
import {getByType} from '../../testUtils/hostQueries';

describe('CustomDatePicker', () => {
  it('renders without crashing given minimal props', async () => {
    const {getByText} = await render(<CustomDatePicker text="birthDate" />);
    expect(getByText('birthDate')).toBeTruthy();
  });

  it('shows a placeholder when no value is selected', async () => {
    const {getByText} = await render(<CustomDatePicker text="birthDate" />);
    expect(getByText('selectDate')).toBeTruthy();
  });

  it('shows the formatted date when a value is provided', async () => {
    const {queryByText} = await render(
      <CustomDatePicker text="birthDate" value="2020-01-15" />,
    );
    expect(queryByText('selectDate')).toBeNull();
  });

  it('opens the picker modal when pressed while editable', async () => {
    const {getByLabelText} = await render(
      <CustomDatePicker text="birthDate" />,
    );
    await fireEvent.press(getByLabelText('selectDate: birthDate'));
    const picker = getByType('DatePicker' as any);
    expect(picker.props.open).toBe(true);
  });

  it('does not open the picker when isEditable is false', async () => {
    const {getByLabelText} = await render(
      <CustomDatePicker text="birthDate" isEditable={false} />,
    );
    await fireEvent.press(getByLabelText('selectDate: birthDate'));
    const picker = getByType('DatePicker' as any);
    expect(picker.props.open).toBe(false);
  });

  it('updates the displayed date and calls onChangeDate on confirm', async () => {
    const onChangeDate = jest.fn();
    const {getByLabelText} = await render(
      <CustomDatePicker text="birthDate" onChangeDate={onChangeDate} />,
    );
    await fireEvent.press(getByLabelText('selectDate: birthDate'));
    const picker = getByType('DatePicker' as any);
    const nextDate = new Date('2021-06-01');
    await fireEvent(picker, 'confirm', nextDate);
    expect(onChangeDate).toHaveBeenCalledWith(nextDate);
  });

  it('closes the picker on cancel', async () => {
    const {getByLabelText} = await render(
      <CustomDatePicker text="birthDate" />,
    );
    await fireEvent.press(getByLabelText('selectDate: birthDate'));
    let picker = getByType('DatePicker' as any);
    expect(picker.props.open).toBe(true);

    await fireEvent(picker, 'cancel');
    picker = getByType('DatePicker' as any);
    expect(picker.props.open).toBe(false);
  });

  it('does not keep a picked date once the value is emptied', async () => {
    const {getByLabelText, getByText, rerender} = await render(
      <CustomDatePicker text="birthDate" />,
    );
    await fireEvent.press(getByLabelText('selectDate: birthDate'));
    await fireEvent(
      getByType('DatePicker' as any),
      'confirm',
      new Date('2000-06-01'),
    );

    await rerender(<CustomDatePicker text="birthDate" value="" />);

    expect(getByText('selectDate')).toBeTruthy();
  });
});
