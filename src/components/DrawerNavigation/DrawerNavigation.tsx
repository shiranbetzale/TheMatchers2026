import React from 'react';
import {createDrawerNavigator, DrawerNavigationOptions} from '@react-navigation/drawer';
import {View} from 'react-native';

import Colors from '../../utils/Colors';
import {drawerData} from '../../data/drawerData';
import {useLanguage} from '../../utils/LanguageProvider';
import {FontsStyle} from '../../utils/FontsStyle';
import {DrawerNavigationType} from './DrawerNavigation.type';
import {styles} from './DrawerNavigation.style';
import DrawerHeader from './DrawerHeader';
import CustomDrawerContent from './CustomDrawerContent';
import {useDrawerRole} from './useDrawerRole';

const Drawer = createDrawerNavigator();

const DrawerNavigation = (props: DrawerNavigationType) => {
  const {initialRoute} = props;
  const {isRTL} = useLanguage();

  const {userRole, roleResolved, canUseDrawer} = useDrawerRole();

  const screenOptionsProps: DrawerNavigationOptions = {
    headerStyle: styles.headerStyle,
    headerTitleStyle: FontsStyle.textDecoration,
    drawerType: 'front',
    drawerPosition: isRTL ? 'right' : 'left',
    drawerStyle: styles.drawerStyle,
    overlayColor: Colors.overlay,
    swipeEnabled: canUseDrawer,
    headerShown: canUseDrawer,
    header: canUseDrawer ? DrawerHeader : undefined,
  };

  return (
    <Drawer.Navigator
      key={`drawer-${roleResolved ? (userRole ?? 'unknown') : 'pending'}`}
      initialRouteName={initialRoute}
      backBehavior="history"
      screenOptions={screenOptionsProps}
      drawerContent={drawerProps =>
        canUseDrawer ? <CustomDrawerContent {...drawerProps} /> : <View />
      }>
      {drawerData.map(stackItem => {
        const isAuthScreen =
          stackItem.name === 'Login' || stackItem.name === 'OnBoarding';

        const isRoleBlocked =
          !isAuthScreen &&
          roleResolved &&
          stackItem.allowedRoles &&
          userRole &&
          !stackItem.allowedRoles.includes(userRole);

        return (
          <Drawer.Screen
            key={stackItem.name}
            initialParams={stackItem.initialParams}
            name={stackItem.name}
            component={stackItem.component}
            options={{
              title: stackItem.title || stackItem.name,
              headerShown: canUseDrawer ? stackItem.isHeaderShown : false,
              drawerItemStyle:
                !canUseDrawer ||
                isAuthScreen ||
                isRoleBlocked ||
                stackItem.hideInDrawer
                  ? {display: 'none'}
                  : undefined,
            }}
          />
        );
      })}
    </Drawer.Navigator>
  );
};

export default DrawerNavigation;
