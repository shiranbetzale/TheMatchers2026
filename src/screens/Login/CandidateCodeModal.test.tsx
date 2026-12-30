import React from 'react';
import {act, cleanup, fireEvent, render} from '@testing-library/react-native';
import CandidateCodeModal from './CandidateCodeModal';

jest.mock('../../components/CustomModal/CustomModal', () => {
  const ReactActual = require('react');
  const {View} = require('react-native');
  return ({visible, children}: any) =>
    visible ? ReactActual.createElement(View, null, children) : null;
});

jest.mock('../../components/CustomButton/CustomButton', () => {
  const ReactActual = require('react');
  const {TouchableOpacity, Text} = require('react-native');
  return ({text, onPress, isDisabled, testID}: any) =>
    ReactActual.createElement(
      TouchableOpacity,
      {
        onPress: isDisabled ? undefined : onPress,
        disabled: isDisabled,
        testID: testID || `button-${text}`,
      },
      ReactActual.createElement(Text, null, text),
    );
});

jest.mock('../../components/CustomText/CustomText', () => {
  const ReactActual = require('react');
  const {Text} = require('react-native');
  return ({text}: any) => ReactActual.createElement(Text, null, text);
});

jest.mock('../../components/CustomInput/CustomInput', () => {
  const ReactActual = require('react');
  const {TextInput} = require('react-native');
  return ({placeholder, value, onChangeText}: any) =>
    ReactActual.createElement(TextInput, {
      testID: `input-${placeholder}`,
      value,
      onChangeText,
    });
});

jest.mock('../../components/CloseIcon/CloseIcon', () => {
  const ReactActual = require('react');
  return () => ReactActual.createElement('CloseIcon');
});

const baseProps = {
  visible: true,
  code: '',
  sendErrorKey: '',
  canConfirm: true,
  resendCooldown: 0,
  isSubmitting: false,
  isRTL: false,
  t: (key: string) => key,
  onClose: jest.fn(),
  onChangeCode: jest.fn(),
  onResendCode: jest.fn(),
  onVerifyCode: jest.fn(),
};

afterEach(async () => {
  await cleanup();
});

const makeProps = (overrides: Partial<typeof baseProps> = {}) => ({
  ...baseProps,
  onClose: jest.fn(),
  onChangeCode: jest.fn(),
  onResendCode: jest.fn(),
  onVerifyCode: jest.fn(),
  ...overrides,
});

describe('CandidateCodeModal send-failure options', () => {
  it('shows the SMS error with a retry option', async () => {
    const props = makeProps({sendErrorKey: 'candidateSmsFailed', canConfirm: false});
    const {getByText, getByTestId, queryByTestId} = await render(<CandidateCodeModal {...props} />);

    expect(getByText('candidateSmsFailed')).toBeTruthy();
    expect(queryByTestId('button-candidateVoiceCall')).toBeNull();

    await act(async () => {
      fireEvent.press(getByTestId('button-resendSms'));
    });
    expect(props.onResendCode).toHaveBeenCalledTimes(1);
  });

  it('does not allow confirming a code when no confirmation exists', async () => {
    const props = makeProps({canConfirm: false, sendErrorKey: 'candidateSmsFailed'});
    const {getByTestId} = await render(<CandidateCodeModal {...props} />);

    await act(async () => {
      fireEvent.press(getByTestId('button-confirm'));
    });
    expect(props.onVerifyCode).not.toHaveBeenCalled();
  });

  it('offers no matchmaker-code fallback in any state', async () => {
    const props = makeProps({sendErrorKey: 'candidateSmsFailed', canConfirm: false});
    const {queryByText} = await render(<CandidateCodeModal {...props} />);

    expect(queryByText(/matchmaker/i)).toBeNull();
    expect(queryByText('candidateFallbackCodeSubtitle')).toBeNull();
  });
});
