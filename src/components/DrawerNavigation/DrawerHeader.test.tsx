import React from 'react';
import {render} from '@testing-library/react-native';
import type {DrawerHeaderProps} from '@react-navigation/drawer';
import DrawerHeader from './DrawerHeader';

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({goBack: jest.fn(), canGoBack: () => false}),
}));

jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {get: jest.fn(async () => ({data: {profiles: []}}))},
}));

jest.mock('../../services/session', () => ({
  getSessionUser: jest.fn(async () => ({
    id: 'mm-1',
    role: 'matchmaker',
    phone: '',
  })),
}));

const navigation = {
  navigate: jest.fn(),
  toggleDrawer: jest.fn(),
  isFocused: () => true,
  addListener: () => jest.fn(),
} as any;

// DrawerHeader only uses navigation and route; the rest of DrawerHeaderProps is not needed here.
const headerProps = (routeName: string) =>
  ({navigation, route: {name: routeName}}) as unknown as DrawerHeaderProps;

describe('DrawerHeader calendar button', () => {
  it('shows the calendar button on ordinary screens', async () => {
    const {findByTestId} = await render(
      <DrawerHeader {...headerProps('AllCardsScreen')} />,
    );

    expect(await findByTestId('button-calendarHeader')).toBeTruthy();
  });

  it('does not show the calendar button on the wizard', async () => {
    const {queryByTestId} = await render(
      <DrawerHeader {...headerProps('Wizard')} />,
    );

    expect(queryByTestId('button-calendarHeader')).toBeNull();
  });
});
