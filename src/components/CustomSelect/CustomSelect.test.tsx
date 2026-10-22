import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import CustomSelect from './CustomSelect';
import {Option} from '../../utils/FormFields.type';

const options: Option[] = [
  {id: 1, name: 'tribe', label: 'Ashkenazi'},
  {id: 2, name: 'tribe', label: 'Sephardi'},
];

describe('CustomSelect', () => {
  it('renders without crashing with minimal props', async () => {
    const {getByText} = await render(
      <CustomSelect text="tribe" options={options} onSelect={() => {}} />,
    );
    expect(getByText('tribe')).toBeTruthy();
  });

  it('shows a placeholder when no value is selected', async () => {
    const {getByText} = await render(
      <CustomSelect text="tribe" options={options} onSelect={() => {}} />,
    );
    expect(getByText('selectPlaceholder')).toBeTruthy();
  });

  it('shows the label of the option matching the value prop', async () => {
    const {getByText} = await render(
      <CustomSelect
        text="tribe"
        options={options}
        value="Ashkenazi"
        onSelect={() => {}}
      />,
    );
    expect(getByText('Ashkenazi')).toBeTruthy();
  });

  it('opens the inline options list and selects an option', async () => {
    const onSelect = jest.fn();
    const {getByLabelText, getByText} = await render(
      <CustomSelect
        text="tribe"
        options={options}
        presentation="inline"
        onSelect={onSelect}
      />,
    );
    await fireEvent.press(getByLabelText('tribe: selectPlaceholder'));
    await fireEvent.press(getByText('Sephardi'));
    expect(onSelect).toHaveBeenCalledWith(options[1]);
  });

  it('does not open the options list when isEditable is false', async () => {
    const {getByLabelText, queryByText} = await render(
      <CustomSelect
        text="tribe"
        options={options}
        presentation="inline"
        isEditable={false}
        onSelect={() => {}}
      />,
    );
    await fireEvent.press(getByLabelText('tribe: selectPlaceholder'));
    expect(queryByText('Sephardi')).toBeNull();
  });

  it('shows a clear button when allowClear is set and a value is selected', async () => {
    const onSelect = jest.fn();
    const {getByLabelText} = await render(
      <CustomSelect
        text="tribe"
        options={options}
        value="Ashkenazi"
        allowClear
        onSelect={onSelect}
      />,
    );
    await fireEvent.press(getByLabelText('clearSelection'));
    expect(onSelect).toHaveBeenCalledWith(undefined);
  });

  it('does not show a clear button when there is no value selected', async () => {
    const {queryByLabelText} = await render(
      <CustomSelect
        text="tribe"
        options={options}
        allowClear
        onSelect={() => {}}
      />,
    );
    expect(queryByLabelText('clearSelection')).toBeNull();
  });

  it('resyncs the displayed selection when the value prop changes to a different non-empty value', async () => {
    const {getByText, queryByText, rerender} = await render(
      <CustomSelect
        text="tribe"
        options={options}
        value="Ashkenazi"
        onSelect={() => {}}
      />,
    );
    expect(getByText('Ashkenazi')).toBeTruthy();

    await rerender(
      <CustomSelect
        text="tribe"
        options={options}
        value="Sephardi"
        onSelect={() => {}}
      />,
    );

    expect(getByText('Sephardi')).toBeTruthy();
    expect(queryByText('Ashkenazi')).toBeNull();
  });
});
