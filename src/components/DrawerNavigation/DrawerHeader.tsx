import React from 'react';
import {DrawerHeaderProps} from '@react-navigation/drawer';

import CalendarHeaderButton from '../CalendarHeaderButton/CalendarHeaderButton';
import CustomMenu from '../CustomMenu/CustomMenu';

const DrawerHeader = ({navigation, route}: DrawerHeaderProps) => (
  <CustomMenu
    isBackHidden={route.name === 'MainScreen'}
    onPressMenu={() => navigation.toggleDrawer()}
    headerAction={
      <CalendarHeaderButton
        routeName={route.name}
        navigation={navigation}
        onPress={() => navigation.navigate('MeetingCalendarScreen')}
      />
    }
  />
);

export default DrawerHeader;
