import React from 'react';
import {act, render, fireEvent, waitFor} from '@testing-library/react-native';
import CustomAutocomplete from './CustomAutocomplete';
import {fetchIsraelCities} from '../../services/cities';

jest.mock('../../services/cities', () => ({
  fetchIsraelCities: jest.fn(() => Promise.resolve([])),
}));

const options = [
  {id: 1, name: 'city', label: 'Tel Aviv'},
  {id: 2, name: 'city', label: 'Jerusalem'},
  {id: 3, name: 'city', label: 'Haifa'},
];

describe('CustomAutocomplete', () => {
  it('renders without crashing given minimal props', async () => {
    const {getByText} = await render(
      <CustomAutocomplete text="cityLabel" options={[]} />,
    );
    expect(getByText('cityLabel')).toBeTruthy();
  });

  it('does not show suggestions until the input is focused', async () => {
    const {queryByText} = await render(
      <CustomAutocomplete text="cityLabel" options={options} />,
    );
    expect(queryByText('Tel Aviv')).toBeNull();
  });

  it('shows all options when focused with an empty value', async () => {
    const {getByText, getByPlaceholderText} = await render(
      <CustomAutocomplete text="cityLabel" options={options} />,
    );
    await fireEvent(getByPlaceholderText('selectPlaceholder'), 'focus');
    options.forEach(option => expect(getByText(option.label)).toBeTruthy());
  });

  it('filters options as the user types', async () => {
    const {getByText, queryByText, getByPlaceholderText} = await render(
      <CustomAutocomplete text="cityLabel" options={options} />,
    );
    const input = getByPlaceholderText('selectPlaceholder');
    await fireEvent(input, 'focus');
    await fireEvent.changeText(input, 'jer');
    expect(getByText('Jerusalem')).toBeTruthy();
    expect(queryByText('Tel Aviv')).toBeNull();
  });

  it('shows a no-results message when nothing matches', async () => {
    const {getByText, getByPlaceholderText} = await render(
      <CustomAutocomplete text="cityLabel" options={options} />,
    );
    const input = getByPlaceholderText('selectPlaceholder');
    await fireEvent(input, 'focus');
    await fireEvent.changeText(input, 'zzz');
    expect(getByText('noResults')).toBeTruthy();
  });

  it('selects an option, closing the panel and firing callbacks', async () => {
    const onChangeText = jest.fn();
    const onSelect = jest.fn();
    const {getByText, queryByText, getByPlaceholderText} = await render(
      <CustomAutocomplete
        text="cityLabel"
        options={options}
        onChangeText={onChangeText}
        onSelect={onSelect}
      />,
    );
    const input = getByPlaceholderText('selectPlaceholder');
    await fireEvent(input, 'focus');
    await fireEvent.press(getByText('Haifa'));
    expect(onChangeText).toHaveBeenCalledWith('Haifa');
    expect(onSelect).toHaveBeenCalledWith(options[2]);
    expect(queryByText('Tel Aviv')).toBeNull();
  });

  it('does not show suggestions when isEditable is false', async () => {
    const {queryByText, getByPlaceholderText} = await render(
      <CustomAutocomplete
        text="cityLabel"
        options={options}
        isEditable={false}
      />,
    );
    await fireEvent(getByPlaceholderText('selectPlaceholder'), 'focus');
    expect(queryByText('Tel Aviv')).toBeNull();
  });

  it('shows a loading state and remote results for the israelCities source', async () => {
    jest.useFakeTimers();
    (fetchIsraelCities as jest.Mock).mockResolvedValueOnce([
      {id: 10, name: 'city', label: 'Netanya'},
    ]);
    const {getByText, getByPlaceholderText, queryByText} = await render(
      <CustomAutocomplete
        text="cityLabel"
        options={[]}
        autocompleteSource="israelCities"
      />,
    );
    await fireEvent(getByPlaceholderText('selectPlaceholder'), 'focus');
    expect(getByText('loading')).toBeTruthy();

    await act(async () => {
      jest.advanceTimersByTime(250);
    });
    jest.useRealTimers();

    await waitFor(() => expect(getByText('Netanya')).toBeTruthy());
    expect(queryByText('loading')).toBeNull();
  });

  it('does not keep the previous text once the value is emptied', async () => {
    const {queryByDisplayValue, rerender} = await render(
      <CustomAutocomplete text="cityLabel" options={options} value="Haifa" />,
    );

    await rerender(
      <CustomAutocomplete text="cityLabel" options={options} value="" />,
    );

    expect(queryByDisplayValue('Haifa')).toBeNull();
  });
});
