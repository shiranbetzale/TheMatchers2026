import React from 'react';
import {render, fireEvent} from '@testing-library/react-native';
import CustomTitleCollapse from './CustomTitleCollapse';

describe('CustomTitleCollapse', () => {
  it('renders the title', async () => {
    const {getByText} = await render(
      <CustomTitleCollapse title="Section A" handlePress={() => {}} />,
    );
    expect(getByText('Section A')).toBeTruthy();
  });

  it('fires handlePress when pressed', async () => {
    const handlePress = jest.fn();
    const {getByLabelText} = await render(
      <CustomTitleCollapse title="Section A" handlePress={handlePress} />,
    );
    await fireEvent.press(getByLabelText('Section A'));
    expect(handlePress).toHaveBeenCalledTimes(1);
  });

  it('marks accessibility state disabled when isDisabled is true', async () => {
    const {getByLabelText} = await render(
      <CustomTitleCollapse title="Section A" handlePress={() => {}} isDisabled />,
    );
    expect(getByLabelText('Section A').props.accessibilityState.disabled).toBe(true);
  });
});
