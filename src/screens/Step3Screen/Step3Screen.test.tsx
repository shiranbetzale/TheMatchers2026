import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import Step3Screen from './Step3Screen';

const mockOnChange = jest.fn();
jest.mock('../../components/UploadPictures/UploadPictures', () => {
  const ReactActual = require('react');
  const {TouchableOpacity, Text} = require('react-native');
  return {
    __esModule: true,
    default: (props: any) =>
      ReactActual.createElement(
        ReactActual.Fragment,
        null,
        ReactActual.createElement(
          TouchableOpacity,
          {testID: 'select-second', onPress: () => props.onSelect(1)},
          ReactActual.createElement(Text, null, `selected:${props.selectedIndex}`),
        ),
        ReactActual.createElement(TouchableOpacity, {
          testID: 'remove-first',
          onPress: () => props.onChange(props.images.slice(1)),
        }),
      ),
  };
});

const twoImages = JSON.stringify([{uri: 'https://a.jpg'}, {uri: 'https://b.jpg'}]);

describe('Step3Screen picture selection', () => {
  beforeEach(() => mockOnChange.mockClear());

  it('stores the index of the picture chosen for sharing', async () => {
    const onChangeMany = jest.fn();
    const {getByTestId} = await render(
      <Step3Screen
        fieldErrors={{}}
        onChange={mockOnChange}
        onChangeMany={onChangeMany}
        values={{images: twoImages, mainImageIndex: '-1'}}
      />,
    );

    fireEvent.press(getByTestId('select-second'));

    expect(onChangeMany).toHaveBeenCalledWith({mainImageIndex: '1'});
  });

  it('keeps the choice on the same picture when an earlier one is removed', async () => {
    const onChangeMany = jest.fn();
    const {getByTestId} = await render(
      <Step3Screen
        fieldErrors={{}}
        onChange={mockOnChange}
        onChangeMany={onChangeMany}
        values={{images: twoImages, mainImageIndex: '1'}}
      />,
    );

    fireEvent.press(getByTestId('remove-first'));

    // The chosen picture (b.jpg) is now at index 0.
    expect(onChangeMany).toHaveBeenCalledWith({
      images: JSON.stringify([{uri: 'https://b.jpg'}]),
      mainImageIndex: '0',
    });
  });

  it('clears the choice when the chosen picture is removed', async () => {
    const onChangeMany = jest.fn();
    const {getByTestId} = await render(
      <Step3Screen
        fieldErrors={{}}
        onChange={mockOnChange}
        onChangeMany={onChangeMany}
        values={{images: twoImages, mainImageIndex: '0'}}
      />,
    );

    fireEvent.press(getByTestId('remove-first'));

    expect(onChangeMany).toHaveBeenCalledWith({
      images: JSON.stringify([{uri: 'https://b.jpg'}]),
      mainImageIndex: '-1',
    });
  });
});
