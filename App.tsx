import React, {useEffect, useRef} from 'react';
import {SafeAreaView, Animated} from 'react-native';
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

  const {initialRoute, sessionVersion} = useAppInitialRoute();
  const {flushPendingNotificationRoute, handleStateChange} =
    useAppNotifications();


  useEffect(() => {
    // Retries a sign-out push unregistration that could not finish offline.
    flushPendingUnregistration();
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
        setTimeout(enableGlobalApiLoader, 2500);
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
