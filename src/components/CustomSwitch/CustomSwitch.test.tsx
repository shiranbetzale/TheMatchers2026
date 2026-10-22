import React from 'react';
import {render, fireEvent} from '@testing-library/react-native';
import CustomSwitch from './CustomSwitch';
import {getByType} from '../../testUtils/hostQueries';

describe('CustomSwitch', () => {
  it('renders without crashing with minimal props', async () => {
    const {getByText} = await render(<CustomSwitch text="notifications" />);
    expect(getByText('notifications')).toBeTruthy();
  });

  it('reflects value=true as an enabled switch', async () => {
    await render(
      <CustomSwitch text="notifications" value />,
    );
    const {Switch} = require('react-native');
    expect(getByType(Switch).props.value).toBe(true);
  });

  it('reflects value="true" string as an enabled switch', async () => {
    await render(
      <CustomSwitch text="notifications" value="true" />,
    );
    const {Switch} = require('react-native');
    expect(getByType(Switch).props.value).toBe(true);
  });

  it('defaults to disabled when no value is provided', async () => {
    await render(<CustomSwitch text="notifications" />);
    const {Switch} = require('react-native');
    expect(getByType(Switch).props.value).toBe(false);
  });

  it('calls handleToggle with the next value on toggle', async () => {
    const handleToggle = jest.fn();
    await render(
      <CustomSwitch text="notifications" value={false} handleToggle={handleToggle} />,
    );
    const {Switch} = require('react-native');
    await fireEvent(getByType(Switch), 'onValueChange', true);
    expect(handleToggle).toHaveBeenCalledWith(true);
  });

  it('does not toggle when isEditable is false', async () => {
    const handleToggle = jest.fn();
    await render(
      <CustomSwitch
        text="notifications"
        value={false}
        isEditable={false}
        handleToggle={handleToggle}
      />,
    );
    const {Switch} = require('react-native');
    await fireEvent(getByType(Switch), 'onValueChange', true);
    expect(handleToggle).not.toHaveBeenCalled();
  });

  it('resyncs internal state when the value prop changes', async () => {
    const {rerender} = await render(
      <CustomSwitch text="notifications" value={false} />,
    );
    const {Switch} = require('react-native');
    expect(getByType(Switch).props.value).toBe(false);

    await rerender(<CustomSwitch text="notifications" value />);
    expect(getByType(Switch).props.value).toBe(true);
  });
});
