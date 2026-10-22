import React from 'react';
import {Text} from 'react-native';
import {render, fireEvent} from '@testing-library/react-native';
import CustomModal from './CustomModal';

describe('CustomModal', () => {
  it('renders without crashing given minimal props', async () => {
    const {toJSON} = await render(
      <CustomModal visible>
        <Text>content</Text>
      </CustomModal>,
    );
    expect(toJSON()).toBeTruthy();
  });

  it('renders children directly when no shell props are used', async () => {
    const {getByText} = await render(
      <CustomModal visible>
        <Text>plain content</Text>
      </CustomModal>,
    );
    expect(getByText('plain content')).toBeTruthy();
  });

  it('renders title and subtitle when using the shell', async () => {
    const {getByText} = await render(
      <CustomModal visible title="My Title" subtitle="My Subtitle">
        <Text>content</Text>
      </CustomModal>,
    );
    expect(getByText('My Title')).toBeTruthy();
    expect(getByText('My Subtitle')).toBeTruthy();
  });

  it('shows a close button and fires onClose when pressed', async () => {
    const onClose = jest.fn();
    const {getByLabelText} = await render(
      <CustomModal visible showCloseButton onClose={onClose}>
        <Text>content</Text>
      </CustomModal>,
    );
    await fireEvent.press(getByLabelText('close'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not render a close button when showCloseButton is false', async () => {
    const {queryByLabelText} = await render(
      <CustomModal visible>
        <Text>content</Text>
      </CustomModal>,
    );
    expect(queryByLabelText('close')).toBeNull();
  });

  it('calls onClose on backdrop press when closeOnBackdropPress is true', async () => {
    const onClose = jest.fn();
    const {getAllByRole} = await render(
      <CustomModal
        visible
        title="Title"
        closeOnBackdropPress
        onClose={onClose}>
        <Text>content</Text>
      </CustomModal>,
    );
    const buttons = getAllByRole('button');
    await fireEvent.press(buttons[0]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
