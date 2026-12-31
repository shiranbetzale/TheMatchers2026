import React, {useEffect, useRef} from 'react';
import {AppState, SafeAreaView, Animated} from 'react-native';
import 'react-native-gesture-handler';
import {NavigationContainer} from '@react-navigation/native';
import DrawerNavigation from './src/components/DrawerNavigation/DrawerNavigation';
import {LanguageProvider, useLanguage} from './src/utils/LanguageProvider';
import {LoadingProvider} from './src/utils/LoadingProvider';
import GlobalLoader from './src/utils/GlobalLoader';
import {MessageProvider} from './src/utils/MessageProvider';
import firebase from '@react-native-firebase/app';
import {enableGlobalApiLoader} from './src/services/api';
import {
  flushPendingUnregistration,
  setupBackgroundPushNotifications,
} from './src/services/pushNotifications';
import {navigationRef} from './navigationRef';
import {flushPendingRevocations} from './src/services/revocationQueue';
import {useAppInitialRoute} from './useAppInitialRoute';
import {useAppNotifications} from './useAppNotifications';
import {styles} from './App.style';

if (__DEV__) {
  console.log('Firebase Apps:', firebase.apps.length);
  console.log('Firebase App Name:', firebase.app().name);
}

setupBackgroundPushNotifications();

const AppContent = () => {
  const {isRTL} = useLanguage();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const globalLoaderEnabledRef = useRef(false);
  const loaderTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (loaderTimerRef.current) {
      clearTimeout(loaderTimerRef.current);
    }
  }, []);

  const {initialRoute, sessionVersion} = useAppInitialRoute();
  const {flushPendingNotificationRoute, handleStateChange} =
    useAppNotifications();


  useEffect(() => {
    // Finishes sign-outs kept from an earlier version, then retries sign-outs
    // that could not reach the server. Retries also run when the app returns
    // to the foreground.
    flushPendingUnregistration();
    void flushPendingRevocations();

    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        void flushPendingRevocations();
      }
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (initialRoute !== null) {
      // Fade-in אפקט כאשר המסך מוכן לרינדור
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start(({finished}) => {
        if (!finished || globalLoaderEnabledRef.current) {
          return;
        }

        globalLoaderEnabledRef.current = true;
        loaderTimerRef.current = setTimeout(enableGlobalApiLoader, 2500);
      });
    }
  }, [fadeAnim, initialRoute]);

  if (initialRoute === null) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
        },
      ]}>
      <SafeAreaView style={styles.safeArea}>
        <NavigationContainer
          ref={navigationRef}
          onReady={flushPendingNotificationRoute}
          onStateChange={handleStateChange}
          key={`${isRTL ? 'rtl' : 'ltr'}-${initialRoute}-${sessionVersion}`}>
          <DrawerNavigation
            key={`${sessionVersion}`}
            initialRoute={initialRoute}
          />
        </NavigationContainer>
      </SafeAreaView>
    </Animated.View>
  );
};

const App = () => (
  <LanguageProvider>
    <MessageProvider>
      <LoadingProvider>
        <AppContent />
        <GlobalLoader />
      </LoadingProvider>
    </MessageProvider>
  </LanguageProvider>
);

export default App;
