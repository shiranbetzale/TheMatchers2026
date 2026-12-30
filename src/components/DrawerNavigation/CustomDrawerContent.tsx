import React, {useCallback, useEffect, useState} from 'react';
import {DrawerContentComponentProps, DrawerContentScrollView} from '@react-navigation/drawer';
import {CommonActions, useFocusEffect} from '@react-navigation/native';
import {Text, View} from 'react-native';

import CustomButton, {BUTTON_ICON_SIZE} from '../CustomButton/CustomButton';
import CustomText from '../CustomText/CustomText';
import LogoutIcon from '../../assets/images/logout.svg';
import {clearSession, getSessionUser} from '../../services/session';
import {useLanguage} from '../../utils/LanguageProvider';
import {styles} from './DrawerNavigation.style';
import {countUnhandledContactRequests, getDrawerIcon} from './DrawerNavigation.helpers';
import api from '../../services/api';
import LegalLinks from '../LegalLinks/LegalLinks';

const CONTACT_REQUESTS_POLL_MS = 5 * 60 * 1000;

const CustomDrawerContent = (props: DrawerContentComponentProps) => {
  const {descriptors, navigation, state} = props;
  const {isRTL} = useLanguage();

  const [profileName, setProfileName] = useState('');
  const [unhandledRequests, setUnhandledRequests] = useState(0);

  const visibleRoutes = state.routes.filter(route => {
    const descriptor = descriptors[route.key];
    const drawerItemStyle = descriptor?.options?.drawerItemStyle as
      | {display?: string}
      | undefined;

    return drawerItemStyle?.display !== 'none';
  });

  const drawerRoutes = visibleRoutes.length > 0 ? visibleRoutes : state.routes;

  const canSeeContactRequests = visibleRoutes.some(
    route => route.name === 'ContactRequestsScreen',
  );

  // Admins only: refresh the count while the drawer is open.
  useEffect(() => {
    if (!canSeeContactRequests) {
      setUnhandledRequests(0);
      return;
    }

    let active = true;

    const loadCount = async () => {
      try {
        const response = await api.get<{requests?: {status?: string}[]}>(
          '/api/contact/requests',
          {skipLoader: true},
        );

        if (active) {
          setUnhandledRequests(
            countUnhandledContactRequests(response.data?.requests),
          );
        }
      } catch {
        // Keep the last known count; the inbox screen reports load errors.
      }
    };

    loadCount();
    const timer = setInterval(loadCount, CONTACT_REQUESTS_POLL_MS);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [canSeeContactRequests]);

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

              {route.name === 'ContactRequestsScreen' && unhandledRequests > 0 ? (
                <View
                  accessibilityLabel={`${unhandledRequests} unhandled contact requests`}
                  style={styles.unhandledBadge}>
                  <Text style={styles.unhandledBadgeText}>
                    {unhandledRequests > 99 ? '99+' : unhandledRequests}
                  </Text>
                </View>
              ) : null}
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
