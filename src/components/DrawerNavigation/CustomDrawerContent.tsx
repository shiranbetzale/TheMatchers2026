import React, {useCallback, useState} from 'react';
import {DrawerContentComponentProps, DrawerContentScrollView} from '@react-navigation/drawer';
import {CommonActions, useFocusEffect} from '@react-navigation/native';
import {Text, View} from 'react-native';

import CustomButton, {BUTTON_ICON_SIZE} from '../CustomButton/CustomButton';
import CustomText from '../CustomText/CustomText';
import LogoutIcon from '../../assets/images/logout.svg';
import {clearSession, getSessionUser} from '../../services/session';
import {useLanguage} from '../../utils/LanguageProvider';
import {styles} from './DrawerNavigation.style';
import {getDrawerIcon} from './DrawerNavigation.helpers';
import LegalLinks from '../LegalLinks/LegalLinks';

const CustomDrawerContent = (props: DrawerContentComponentProps) => {
  const {descriptors, navigation, state} = props;
  const {isRTL} = useLanguage();

  const [profileName, setProfileName] = useState('');

  const visibleRoutes = state.routes.filter(route => {
    const descriptor = descriptors[route.key];
    const drawerItemStyle = descriptor?.options?.drawerItemStyle as
      | {display?: string}
      | undefined;

    return drawerItemStyle?.display !== 'none';
  });

  const drawerRoutes = visibleRoutes.length > 0 ? visibleRoutes : state.routes;

  const logout = async () => {
    await clearSession();

    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{name: 'Login'}],
      }),
    );
  };

  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      getSessionUser().then(user => {
        if (mounted && user?.name) {
          setProfileName(user.name);
        }
      });

      return () => {
        mounted = false;
      };
    }, []),
  );

  const profileInitial =
    profileName.trim().charAt(0).toUpperCase() || (isRTL ? 'ש' : 'S');

  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={styles.drawerContent}
      showsVerticalScrollIndicator={false}>
      <View style={styles.drawerHeader}>
        <View style={styles.drawerLogo}>
          <Text style={styles.drawerLogoText}>TM</Text>
        </View>

        <Text style={styles.drawerBrand}>The Matchers</Text>

        <CustomText text="mainHeroSubtitle" customStyle={styles.drawerSubtitle} />
      </View>

      <View style={styles.drawerProfileCard}>
        <View style={styles.profileAvatar}>
          <Text style={styles.profileAvatarText}>{profileInitial}</Text>
        </View>

        <View style={styles.profileTextBlock}>
          <Text style={styles.profileName}>{profileName}</Text>

          <CustomText text="activeMatchmaker" customStyle={styles.profileRole} />
        </View>
      </View>

      <View style={styles.drawerSection}>
        {drawerRoutes.map(route => {
          const descriptor = descriptors[route.key];
          const labelKey = String(descriptor?.options?.title || route.name);
          const isFocused = state.routes[state.index]?.key === route.key;

          return (
            <CustomButton
              unstyled
              key={route.key}
              activeOpacity={0.84}
              onPress={() => {
                if (route.name === 'Wizard') {
                  navigation.navigate('Wizard', {
                    mode: 'create',
                    resetToken: Date.now(),
                  });
                  return;
                }

                navigation.navigate(route.name);
              }}
              style={[
                styles.drawerItem,
                isRTL ? styles.drawerItemRtl : styles.drawerItemLtr,
                isFocused && styles.drawerItemActive,
              ]}>
              <View
                style={[
                  styles.drawerItemIcon,
                  isFocused && styles.drawerItemIconActive,
                ]}>
                {getDrawerIcon(route.name)}
              </View>

              <CustomText
                text={labelKey}
                customStyle={[
                  styles.drawerItemText,
                  isFocused && styles.drawerItemTextActive,
                  isRTL ? styles.drawerTextRight : styles.drawerTextLeft,
                ]}
              />
            </CustomButton>
          );
        })}
      </View>

      <CustomButton
        unstyled
        activeOpacity={0.84}
        onPress={logout}
        style={[
          styles.logoutButton,
          isRTL ? styles.logoutButtonRtl : styles.logoutButtonLtr,
        ]}>
        <View style={styles.logoutIcon}>
          <LogoutIcon width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />
        </View>

        <CustomText text="logout" customStyle={styles.logoutText} />
      </CustomButton>

      <LegalLinks />
    </DrawerContentScrollView>
  );
};

export default CustomDrawerContent;
