const mockAnalyticsInstance = {
  setAnalyticsCollectionEnabled: jest.fn(() => Promise.resolve()),
  setUserId: jest.fn(() => Promise.resolve()),
  setUserProperty: jest.fn(() => Promise.resolve()),
  logScreenView: jest.fn(() => Promise.resolve()),
  logEvent: jest.fn(() => Promise.resolve()),
};

const mockCrashlyticsInstance = {
  setCrashlyticsCollectionEnabled: jest.fn(() => Promise.resolve()),
  setAttribute: jest.fn(() => Promise.resolve()),
  setUserId: jest.fn(() => Promise.resolve()),
  log: jest.fn(),
  recordError: jest.fn(),
};

jest.mock('@react-native-firebase/analytics', () => ({
  __esModule: true,
  default: jest.fn(() => mockAnalyticsInstance),
}));

jest.mock('@react-native-firebase/crashlytics', () => ({
  __esModule: true,
  default: jest.fn(() => mockCrashlyticsInstance),
}));

import {
  initializeMonitoring,
  setMonitoringUser,
  logScreenView,
  logAppEvent,
  recordAppError,
} from './monitoring';

beforeEach(() => {
  jest.clearAllMocks();
});

describe('initializeMonitoring', () => {
  test('enables analytics and crashlytics collection', async () => {
    await initializeMonitoring();

    expect(mockAnalyticsInstance.setAnalyticsCollectionEnabled).toHaveBeenCalledWith(true);
    expect(mockCrashlyticsInstance.setCrashlyticsCollectionEnabled).toHaveBeenCalledWith(true);
    expect(mockCrashlyticsInstance.setAttribute).toHaveBeenCalledWith(
      'app_environment',
      expect.any(String),
    );
  });

  test('does not throw when the native module rejects', async () => {
    mockAnalyticsInstance.setAnalyticsCollectionEnabled.mockRejectedValueOnce(
      new Error('native failure'),
    );

    await expect(initializeMonitoring()).resolves.toBeUndefined();
  });
});

describe('setMonitoringUser', () => {
  test('sets the user id on both analytics and crashlytics', async () => {
    await setMonitoringUser({id: 'user-1', role: 'admin'});

    expect(mockAnalyticsInstance.setUserId).toHaveBeenCalledWith('user-1');
    expect(mockCrashlyticsInstance.setUserId).toHaveBeenCalledWith('user-1');
    expect(mockAnalyticsInstance.setUserProperty).toHaveBeenCalledWith('role', 'admin');
    expect(mockCrashlyticsInstance.setAttribute).toHaveBeenCalledWith('role', 'admin');
  });

  test('falls back to phone when id is missing', async () => {
    await setMonitoringUser({phone: '0500000001'});
    expect(mockAnalyticsInstance.setUserId).toHaveBeenCalledWith('0500000001');
  });

  test('does nothing destructive when called with no user', async () => {
    await setMonitoringUser();
    expect(mockAnalyticsInstance.setUserId).not.toHaveBeenCalled();
  });
});

describe('logScreenView', () => {
  test('logs a screen view with a trimmed name', async () => {
    await logScreenView('  MainScreen  ');
    expect(mockAnalyticsInstance.logScreenView).toHaveBeenCalledWith({
      screen_name: 'MainScreen',
      screen_class: 'MainScreen',
    });
  });

  test('skips logging when the screen name is empty', async () => {
    await logScreenView('   ');
    expect(mockAnalyticsInstance.logScreenView).not.toHaveBeenCalled();
  });
});

describe('logAppEvent', () => {
  test('includes the app environment alongside custom params', async () => {
    await logAppEvent('login_success', {method: 'password'});

    expect(mockAnalyticsInstance.logEvent).toHaveBeenCalledWith(
      'login_success',
      expect.objectContaining({method: 'password', app_environment: expect.any(String)}),
    );
  });
});

describe('recordAppError', () => {
  test('logs context and records a real Error instance', () => {
    recordAppError('a plain string error', 'checkout');

    expect(mockCrashlyticsInstance.log).toHaveBeenCalledWith('checkout');
    expect(mockCrashlyticsInstance.recordError).toHaveBeenCalledWith(
      expect.objectContaining({message: 'a plain string error'}),
    );
  });

  test('passes an existing Error instance through unchanged', () => {
    const error = new Error('boom');
    recordAppError(error);

    expect(mockCrashlyticsInstance.recordError).toHaveBeenCalledWith(error);
  });
});
