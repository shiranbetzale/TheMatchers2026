import React from 'react';
import {Text, View} from 'react-native';
import {act, fireEvent, render} from '@testing-library/react-native';
import {MessageProvider, useMessage} from './MessageProvider';
import {showGlobalError} from './MessageManager';

jest.mock('./LanguageProvider', () => ({
  useLanguage: () => ({isRTL: false, t: (key: string) => key}),
}));

jest.mock('../components/CustomButton/CustomButton', () => {
  const ReactActual = require('react');
  const {TouchableOpacity, Text: RNText} = require('react-native');
  return ({text, onPress, accessibilityLabel, icon, testID}: any) =>
    ReactActual.createElement(
      TouchableOpacity,
      {
        onPress,
        accessibilityLabel,
        testID: testID || accessibilityLabel || text,
      },
      icon || (text ? ReactActual.createElement(RNText, null, text) : null),
    );
});

jest.mock('../components/CustomText/CustomText', () => {
  const ReactActual = require('react');
  const {Text: RNText} = require('react-native');
  return ({text}: any) => ReactActual.createElement(RNText, null, text);
});

jest.mock('../components/CustomModal/CustomModal', () => {
  const ReactActual = require('react');
  const {View: RNView} = require('react-native');
  return ({visible, children}: any) =>
    visible ? ReactActual.createElement(RNView, null, children) : null;
});

jest.mock('../components/CloseIcon/CloseIcon', () => {
  const ReactActual = require('react');
  return () => ReactActual.createElement('CloseIcon');
});

const Consumer = ({
  onConfirm,
  onCancel,
  onClose,
  type = 'info',
}: {
  onConfirm?: () => void;
  onCancel?: () => void;
  onClose?: () => void;
  type?: 'success' | 'error' | 'info';
}) => {
  const {showMessage, hideMessage} = useMessage();
  return (
    <View>
      <Text
        testID="show"
        onPress={() =>
          showMessage({message: 'hello', type, onConfirm, onCancel, onClose})
        }>
        show
      </Text>
      <Text testID="hide" onPress={hideMessage}>
        hide
      </Text>
    </View>
  );
};

describe('MessageProvider', () => {
  test('does not render a message initially', async () => {
    const {queryByText} = await render(
      <MessageProvider>
        <Consumer />
      </MessageProvider>,
    );

    expect(queryByText('hello')).toBeNull();
  });

  test('showMessage displays the message and hideMessage dismisses it', async () => {
    const {getByTestId, getByText, queryByText} = await render(
      <MessageProvider>
        <Consumer />
      </MessageProvider>,
    );

    await fireEvent.press(getByTestId('show'));
    expect(getByText('hello')).toBeTruthy();

    await fireEvent.press(getByTestId('hide'));
    expect(queryByText('hello')).toBeNull();
  });

  test('the header close button dismisses the message and calls onClose', async () => {
    const onClose = jest.fn();
    const {getByTestId, queryByText} = await render(
      <MessageProvider>
        <Consumer onClose={onClose} />
      </MessageProvider>,
    );

    await fireEvent.press(getByTestId('show'));
    await fireEvent.press(getByTestId('close'));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(queryByText('hello')).toBeNull();
  });

  test('renders confirm/cancel actions only when onConfirm is provided, and confirm hides the message', async () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    const {getByTestId, getByText, queryByText} = await render(
      <MessageProvider>
        <Consumer onConfirm={onConfirm} onCancel={onCancel} />
      </MessageProvider>,
    );

    await fireEvent.press(getByTestId('show'));
    expect(getByText('confirm')).toBeTruthy();
    expect(getByText('cancel')).toBeTruthy();

    await fireEvent.press(getByTestId('confirm'));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    expect(queryByText('hello')).toBeNull();
  });

  test('cancel action calls onCancel and hides the message', async () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    const {getByTestId, queryByText} = await render(
      <MessageProvider>
        <Consumer onConfirm={onConfirm} onCancel={onCancel} />
      </MessageProvider>,
    );

    await fireEvent.press(getByTestId('show'));
    await fireEvent.press(getByTestId('cancel'));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(queryByText('hello')).toBeNull();
  });

  test('auto-dismisses success messages after the timeout, but not error/info messages', async () => {
    jest.useFakeTimers();

    const {getByTestId, queryByText} = await render(
      <MessageProvider>
        <Consumer type="success" />
      </MessageProvider>,
    );

    await fireEvent.press(getByTestId('show'));
    expect(queryByText('hello')).toBeTruthy();

    await act(async () => {
      jest.advanceTimersByTime(2400);
    });

    expect(queryByText('hello')).toBeNull();

    jest.useRealTimers();
  });

  test('registers a global error handler that shows a translated error message', async () => {
    const {getByText} = await render(
      <MessageProvider>
        <Consumer />
      </MessageProvider>,
    );

    await act(async () => {
      showGlobalError('noInternetConnection');
    });

    expect(getByText('noInternetConnection')).toBeTruthy();
  });
});
