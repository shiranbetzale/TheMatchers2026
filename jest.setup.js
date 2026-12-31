const mockReact = require('react');

global.__DEV__ = true;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';

if (/[\\/]backend[\\/]/.test(expect.getState().testPath)) {
  require('./backend/testUtils/supertestPorts');
}

// Returns undefined-resolving jest.fn()s for any method that isn't explicitly
// stubbed, so third-party native SDKs (Firebase, Notifee, ...) don't crash
// tests just because some method they expose wasn't anticipated here.
function mockCreateAutoMock(overrides = {}) {
  const cache = new Map();
  return new Proxy(overrides, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (typeof prop === 'symbol' || prop === 'then') return undefined;
      if (!cache.has(prop)) {
        cache.set(prop, jest.fn(() => Promise.resolve(undefined)));
      }
      return cache.get(prop);
    },
  });
}

const mockPassthroughComponent = displayName => {
  const Component = ({children, ...props}) =>
    mockReact.createElement(displayName, props, children);
  Component.displayName = displayName;
  return Component;
};

// The RN jest preset mocks Image as a component whose resolveAssetSource
// returns null, but modules read `.uri` from it at import time.
require('react-native').Image.resolveAssetSource = source => ({
  uri: `asset:${source}`,
});

require('react-native-gesture-handler/jestSetup');

jest.mock('react-native-bootsplash', () => ({
  hide: jest.fn(() => Promise.resolve()),
}));

jest.mock('react-native-worklets', () =>
  require('react-native-worklets/lib/module/mock'),
);

jest.mock('react-native-reanimated', () =>
  require('react-native-reanimated/mock'),
);

jest.mock('@react-native-async-storage/async-storage', () => {
  const {createAsyncStorage} = require('@react-native-async-storage/async-storage/jest');
  return createAsyncStorage('legacy');
});

// Secure storage is native. This in-memory stand-in keeps the same API shape,
// and exposes reset and failure hooks so tests can simulate a locked or
// unavailable keychain.
jest.mock('react-native-keychain', () => {
  const store = new Map();
  const state = {failNextSet: false, failAllSets: false};
  const ACCESSIBLE = {
    WHEN_UNLOCKED: 'AccessibleWhenUnlocked',
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'AccessibleWhenUnlockedThisDeviceOnly',
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'AccessibleAfterFirstUnlockThisDeviceOnly',
  };
  const serviceOf = options => (options && options.service) || 'default';

  return {
    ACCESSIBLE,
    setGenericPassword: jest.fn(async (username, password, options) => {
      if (state.failAllSets || state.failNextSet) {
        state.failNextSet = false;
        return false;
      }
      store.set(serviceOf(options), {username, password, accessible: options?.accessible});
      return {service: serviceOf(options), storage: 'mock'};
    }),
    getGenericPassword: jest.fn(async options => {
      const entry = store.get(serviceOf(options));
      return entry ? {service: serviceOf(options), ...entry} : false;
    }),
    hasGenericPassword: jest.fn(async options => store.has(serviceOf(options))),
    resetGenericPassword: jest.fn(async options => {
      store.delete(serviceOf(options));
      return true;
    }),
    __store: store,
    __state: state,
    __reset: () => {
      store.clear();
      state.failNextSet = false;
      state.failAllSets = false;
    },
  };
});

jest.mock('react-native-get-random-values', () => ({}));

jest.mock('@react-native-firebase/app', () => {
  const appInstance = mockCreateAutoMock();
  return {
    __esModule: true,
    default: {
      apps: [],
      initializeApp: jest.fn(() => appInstance),
      app: jest.fn(() => appInstance),
    },
    getApp: jest.fn(() => appInstance),
  };
});

jest.mock('@react-native-firebase/analytics', () => {
  const instance = mockCreateAutoMock();
  return {__esModule: true, default: jest.fn(() => instance)};
});

jest.mock('@react-native-firebase/crashlytics', () => {
  const instance = mockCreateAutoMock();
  return {__esModule: true, default: jest.fn(() => instance)};
});

jest.mock('@react-native-firebase/auth', () => {
  const instance = mockCreateAutoMock({currentUser: null});
  return {
    __esModule: true,
    default: jest.fn(() => instance),
    FirebaseAuthTypes: {},
  };
});

jest.mock('@react-native-firebase/messaging', () => {
  const messagingInstance = mockCreateAutoMock();
  return {
    __esModule: true,
    getMessaging: jest.fn(() => messagingInstance),
    getToken: jest.fn(() => Promise.resolve('mock-fcm-token')),
    getInitialNotification: jest.fn(() => Promise.resolve(null)),
    hasPermission: jest.fn(() => Promise.resolve(1)),
    onMessage: jest.fn(() => () => {}),
    onNotificationOpenedApp: jest.fn(() => () => {}),
    onTokenRefresh: jest.fn(() => () => {}),
    registerDeviceForRemoteMessages: jest.fn(() => Promise.resolve()),
    requestPermission: jest.fn(() => Promise.resolve(1)),
    setBackgroundMessageHandler: jest.fn(),
    AuthorizationStatus: {AUTHORIZED: 1, DENIED: 0, NOT_DETERMINED: -1, PROVISIONAL: 2},
    FirebaseMessagingTypes: {},
  };
});

jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: mockCreateAutoMock({
    createChannel: jest.fn(() => Promise.resolve('mock-channel-id')),
    onForegroundEvent: jest.fn(() => () => {}),
    onBackgroundEvent: jest.fn(),
  }),
  AndroidImportance: {HIGH: 4, DEFAULT: 3, LOW: 2, MIN: 1, NONE: 0},
  EventType: {
    DISMISSED: 0,
    PRESS: 1,
    ACTION_PRESS: 2,
    DELIVERED: 3,
    TRIGGER_NOTIFICATION_CREATED: 4,
  },
}));

jest.mock('react-native-device-info', () => {
  const mock = {
    getSystemName: jest.fn(() => 'iOS'),
    getSystemVersion: jest.fn(() => '17'),
    hasNotch: jest.fn(() => false),
    isTablet: jest.fn(() => false),
    getUniqueId: jest.fn(() => 'mock-device-id'),
    getVersion: jest.fn(() => '0.0.1'),
    getBuildNumber: jest.fn(() => '1'),
  };
  return {__esModule: true, default: mock, ...mock};
});

jest.mock('react-native-localize', () => ({
  getLocales: jest.fn(() => [
    {languageCode: 'he', countryCode: 'IL', isRTL: true, languageTag: 'he-IL'},
  ]),
  findBestAvailableLanguage: jest.fn(() => ({languageTag: 'he', isRTL: true})),
  getCountry: jest.fn(() => 'IL'),
  getTimeZone: jest.fn(() => 'Asia/Jerusalem'),
  usesMetricSystem: jest.fn(() => true),
}));

jest.mock('react-native-date-picker', () => ({
  __esModule: true,
  default: props => mockReact.createElement('DatePicker', props),
}));

jest.mock('@ptomasroos/react-native-multi-slider', () => ({
  __esModule: true,
  default: props => mockReact.createElement('MultiSlider', props),
}));

jest.mock('react-native-image-picker', () => {
  const emptyResult = {assets: []};
  const respond = (options, callback) => {
    if (typeof callback === 'function') {
      callback(emptyResult);
      return undefined;
    }
    return Promise.resolve(emptyResult);
  };
  return {
    launchCamera: jest.fn(respond),
    launchImageLibrary: jest.fn(respond),
  };
});

jest.mock('react-native-safe-area-context', () => {
  const insets = {top: 0, right: 0, bottom: 0, left: 0};
  const frame = {x: 0, y: 0, width: 0, height: 0};
  return {
    SafeAreaInsetsContext: mockReact.createContext(insets),
    SafeAreaFrameContext: mockReact.createContext(frame),
    SafeAreaProvider: ({children}) => children,
    SafeAreaView: mockPassthroughComponent('SafeAreaView'),
    useSafeAreaInsets: () => insets,
    initialWindowMetrics: {insets, frame: {x: 0, y: 0, width: 0, height: 0}},
  };
});

jest.mock('react-native-screens', () => {
  const Passthrough = ({children}) => children;
  return {
    enableScreens: jest.fn(),
    enableFreeze: jest.fn(),
    screensEnabled: jest.fn(() => false),
    Screen: Passthrough,
    ScreenContainer: Passthrough,
    ScreenStack: Passthrough,
    NativeScreen: Passthrough,
  };
});

jest.mock('@react-native-clipboard/clipboard', () =>
  require('@react-native-clipboard/clipboard/jest/clipboard-mock'),
);
