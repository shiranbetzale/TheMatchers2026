import {useCallback, useEffect, useRef} from 'react';
import {CommonActions} from '@react-navigation/native';

import {
  displayForegroundNotification,
  handleForegroundPushNotifications,
  handleNotificationOpenEvents,
} from './src/services/pushNotifications';
import api from './src/services/api';
import {mapProfileToCard, BackendProfile} from './src/utils/generalFunction';
import {logScreenView, recordAppError} from './src/services/monitoring';
import {
  RootStackParamList,
} from './src/components/MainStackNavigation/MainStackNavigation.type';
import {navigationRef, PendingNotificationRoute} from './navigationRef';

export const useAppNotifications = () => {
  const routeNameRef = useRef<string | undefined>(undefined);
  const pendingNotificationRouteRef = useRef<PendingNotificationRoute | null>(
    null,
  );

  const navigateToNotificationTarget = useCallback(
    (routeName: keyof RootStackParamList, params?: unknown) => {
      if (navigationRef.isReady()) {
        navigationRef.dispatch(
          CommonActions.navigate({
            name: routeName,
            params: params as object | undefined,
          }),
        );
        return;
      }

      pendingNotificationRouteRef.current = {name: routeName, params};
    },
    [],
  );

  const flushPendingNotificationRoute = useCallback(() => {
    const pendingRoute = pendingNotificationRouteRef.current;

    routeNameRef.current = navigationRef.getCurrentRoute()?.name;
    logScreenView(routeNameRef.current);

    if (pendingRoute && navigationRef.isReady()) {
      pendingNotificationRouteRef.current = null;
      navigationRef.dispatch(
        CommonActions.navigate({
          name: pendingRoute.name,
          params: pendingRoute.params as object | undefined,
        }),
      );
    }
  }, []);

  const openCreatedProfile = useCallback(
    async (profileId: string) => {
      try {
        const response = await api.get('/api/profiles', {skipLoader: true});
        const profiles = Array.isArray(response.data?.profiles)
          ? response.data.profiles
          : [];
        const profile = profiles.find(
          (item: BackendProfile) =>
            String(item._id || item.id || '') === profileId,
        );

        if (!profile) {
          navigateToNotificationTarget('AllCardsScreen');
          return;
        }

        navigateToNotificationTarget('MatchCardsScreen', {
          card: mapProfileToCard(profile),
        });
      } catch (error) {
        console.warn('Failed to open profile-created notification', error);
        navigateToNotificationTarget('AllCardsScreen');
      }
    },
    [navigateToNotificationTarget],
  );

  useEffect(() => {
    return handleForegroundPushNotifications(message => {
      displayForegroundNotification(message).catch(error => {
        console.warn('Failed to display foreground notification', error);
        recordAppError(error, 'Failed to display foreground notification');
      });
    });
  }, []);

  useEffect(() => {
    return handleNotificationOpenEvents(data => {
      if (
        data.targetScreen === 'ArchiveScreen' ||
        data.type === 'relationship_status'
      ) {
        navigateToNotificationTarget('ArchiveScreen');
        return;
      }

      if (
        data.targetScreen === 'ContactRequestsScreen' ||
        data.type === 'contact_request_created'
      ) {
        navigateToNotificationTarget('ContactRequestsScreen');
        return;
      }

      if (
        data.targetScreen === 'MatchCardsScreen' ||
        data.type === 'profile_created'
      ) {
        openCreatedProfile(data.profileId || '');
      }
    });
  }, [navigateToNotificationTarget, openCreatedProfile]);

  const handleStateChange = useCallback(() => {
    const previousRouteName = routeNameRef.current;
    const currentRouteName = navigationRef.getCurrentRoute()?.name;

    if (currentRouteName && previousRouteName !== currentRouteName) {
      routeNameRef.current = currentRouteName;
      logScreenView(currentRouteName);
    }
  }, []);

  return {flushPendingNotificationRoute, handleStateChange};
};
