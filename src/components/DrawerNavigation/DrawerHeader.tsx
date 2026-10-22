import React from 'react';
import {DrawerHeaderProps} from '@react-navigation/drawer';

import CustomMenu from '../CustomMenu/CustomMenu';

const DrawerHeader = ({navigation, route}: DrawerHeaderProps) => (
  <CustomMenu
    isBackHidden={route.name === 'MainScreen'}
    onPressMenu={() => navigation.toggleDrawer()}
  />
);

export default DrawerHeader;
