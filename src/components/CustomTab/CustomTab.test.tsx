import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import CustomTab from './CustomTab';

const tabs = [{label: 'first'}, {label: 'second'}, {label: 'third'}];

describe('CustomTab', () => {
  it('renders without crashing with minimal props', async () => {
    const {getByText} = await render(
      <CustomTab tabs={[]} activeTab={0} onTabPress={() => {}} />,
    );
    expect(getByText).toBeTruthy();
  });

  it('renders a button for every tab', async () => {
    const {getByText} = await render(
      <CustomTab tabs={tabs} activeTab={0} onTabPress={() => {}} />,
    );
    tabs.forEach(tab => {
      expect(getByText(tab.label)).toBeTruthy();
    });
  });

  it('marks the active tab as selected via accessibility state', async () => {
    const {getByTestId} = await render(
      <CustomTab tabs={tabs} activeTab={1} onTabPress={() => {}} />,
    );
    expect(
      getByTestId('button-second').props.accessibilityState.selected,
    ).toBe(true);
    expect(
      getByTestId('button-first').props.accessibilityState.selected,
    ).toBe(false);
  });

  it('calls onTabPress with the pressed tab index', async () => {
    const onTabPress = jest.fn();
    const {getByText} = await render(
      <CustomTab tabs={tabs} activeTab={0} onTabPress={onTabPress} />,
    );
    await fireEvent.press(getByText('third'));
    expect(onTabPress).toHaveBeenCalledWith(2);
  });
});
