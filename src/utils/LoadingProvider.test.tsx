import React from 'react';
import {Text, View} from 'react-native';
import {act, fireEvent, render, renderHook} from '@testing-library/react-native';
import {LoadingProvider, useLoading} from './LoadingProvider';
import {hideGlobalLoader, showGlobalLoader} from './LoadingManager';

const Consumer = () => {
  const {isLoading, showLoader, hideLoader} = useLoading();
  return (
    <View>
      <Text testID="status">{isLoading ? 'loading' : 'idle'}</Text>
      <Text testID="show" onPress={showLoader}>
        show
      </Text>
      <Text testID="hide" onPress={hideLoader}>
        hide
      </Text>
    </View>
  );
};

describe('LoadingProvider', () => {
  test('useLoading outside a provider returns a safe no-op default', async () => {
    const {result} = await renderHook(() => useLoading());
    expect(result.current.isLoading).toBe(false);
    expect(() => result.current.showLoader()).not.toThrow();
    expect(() => result.current.hideLoader()).not.toThrow();
  });

  test('showLoader/hideLoader from context toggle isLoading', async () => {
    const {getByTestId} = await render(
      <LoadingProvider>
        <Consumer />
      </LoadingProvider>,
    );

    expect(getByTestId('status').props.children).toBe('idle');

    await fireEvent.press(getByTestId('show'));
    expect(getByTestId('status').props.children).toBe('loading');

    await fireEvent.press(getByTestId('hide'));
    expect(getByTestId('status').props.children).toBe('idle');
  });

  test('wires up the global loading handlers while mounted', async () => {
    const {getByTestId, unmount} = await render(
      <LoadingProvider>
        <Consumer />
      </LoadingProvider>,
    );

    await act(async () => {
      showGlobalLoader();
    });
    expect(getByTestId('status').props.children).toBe('loading');

    await act(async () => {
      hideGlobalLoader();
    });
    expect(getByTestId('status').props.children).toBe('idle');

    await unmount();

    expect(() => showGlobalLoader()).not.toThrow();
  });
});
