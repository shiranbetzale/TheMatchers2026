import {useCallback, useEffect, useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BootSplash from 'react-native-bootsplash';

import {
  getSessionRole,
  isSessionValid,
  subscribeSessionChanges,
} from './src/services/session';
import {registerForPushNotifications} from './src/services/pushNotifications';
import api from './src/services/api';
import {
  initializeMonitoring,
  recordAppError,
  setMonitoringUser,
} from './src/services/monitoring';
import {Route} from './navigationRef';
import {getHomeRouteName} from './src/services/postLoginRoute';

export const useAppInitialRoute = () => {
  const [initialRoute, setInitialRoute] = useState<Route | null>(null);
  const [sessionVersion, setSessionVersion] = useState(0);

  const setupMonitoringUser = useCallback(async () => {
    const role = await getSessionRole();

    await setMonitoringUser({role: role || undefined});
  }, []);

  const resolveInitialRoute = useCallback(async (): Promise<Route> => {
    const seen = await AsyncStorage.getItem('hasSeenOnboarding');
    const hasActiveSession = await isSessionValid();
    const sessionRole = hasActiveSession ? await getSessionRole() : null;

    if (hasActiveSession) {
      registerForPushNotifications();
      setupMonitoringUser();
    }

    if (seen !== 'true') {
      return 'OnBoarding';
    }

    if (!hasActiveSession) {
      return 'Login';
    }

    return getHomeRouteName(sessionRole);
  }, [setupMonitoringUser]);

  useEffect(() => {
    initializeMonitoring();
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        setInitialRoute(await resolveInitialRoute());
      } catch (e) {
        console.warn('Error loading onboarding state:', e);
        recordAppError(e, 'Error loading onboarding state');
        setInitialRoute('Login');
      } finally {
        await BootSplash.hide({fade: true});
      }
    };
    init();
  }, [resolveInitialRoute]);

  useEffect(() => {
    api
      .get('/health', {skipAuthToken: true, skipLoader: true})
      .catch(error => {
        console.warn('Backend warm-up failed', error?.message || error);
        recordAppError(error, 'Backend warm-up failed');
      });
  }, []);

  useEffect(() => {
    // Session changes can arrive faster than their route lookups finish. Only
    // the newest lookup may set the route, so an older one cannot overwrite it.
    let latestTicket = 0;

    return subscribeSessionChanges(() => {
      const ticket = ++latestTicket;
      setupMonitoringUser();
      resolveInitialRoute()
        .then(nextRoute => {
          if (ticket !== latestTicket) {
            return;
          }
          setInitialRoute(nextRoute);
          setSessionVersion(version => version + 1);
        })
        .catch(error => {
          if (ticket !== latestTicket) {
            return;
          }
          console.warn('Failed to refresh navigation session state', error);
          recordAppError(error, 'Failed to refresh navigation session state');
          setInitialRoute('Login');
          setSessionVersion(version => version + 1);
        });
    });
  }, [resolveInitialRoute, setupMonitoringUser]);

  return {initialRoute, sessionVersion};
};
