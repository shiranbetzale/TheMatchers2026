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
  test('reports only the role, never the account id or phone', async () => {
    await setMonitoringUser({id: 'candidate-0500000001', phone: '0500000001', role: 'admin'});

    expect(mockAnalyticsInstance.setUserProperty).toHaveBeenCalledWith('role', 'admin');
    expect(mockCrashlyticsInstance.setAttribute).toHaveBeenCalledWith('role', 'admin');
    const sent = JSON.stringify([
      ...mockAnalyticsInstance.setUserId.mock.calls,
      ...mockCrashlyticsInstance.setUserId.mock.calls,
    ]);
    expect(sent).not.toMatch(/candidate|0500000001/);
  });

  test('clears any previous user id when called with no user', async () => {
    await setMonitoringUser();

    expect(mockAnalyticsInstance.setUserId).toHaveBeenCalledWith(null);
    expect(mockCrashlyticsInstance.setUserId).toHaveBeenCalledWith('');
    expect(mockAnalyticsInstance.setUserProperty).not.toHaveBeenCalled();
  });
});

describe('privacy of analytics and crash reports', () => {
  test('only approved values are forwarded for a known event', async () => {
    await logAppEvent('candidate_saved', {candidate: 'call 0501234567', count: 2});

    const [, params] = mockAnalyticsInstance.logEvent.mock.calls.at(-1);
    expect(params).not.toHaveProperty('candidate');
    expect(params.count).toBe(2);
  });

  test('crash reports carry a scrubbed message, not the raw text', () => {
    recordAppError(new Error('upload failed for 0501234567'), 'save 0501234567');

    const [reported] = mockCrashlyticsInstance.recordError.mock.calls.at(-1);
    expect(reported.message).toBe('upload failed for [PHONE]');
    expect(mockCrashlyticsInstance.log).toHaveBeenLastCalledWith('save [PHONE]');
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

describe('analytics allowlists', () => {
  test('drops custom event names, screen names and unrecognized roles', async () => {
    await logAppEvent('user supplied name', {method: 'password'});
    await logScreenView('MainScreen/12345');
    await setMonitoringUser({role: 'personal detail'});
    expect(mockAnalyticsInstance.logEvent).not.toHaveBeenCalled();
    expect(mockAnalyticsInstance.logScreenView).not.toHaveBeenCalled();
    expect(mockAnalyticsInstance.setUserProperty).not.toHaveBeenCalled();
  });

  test('rejects free text, arbitrary numbers and environment overrides', async () => {
    await logAppEvent('login_success', {method: 'Dana', app_environment: 'Dana', count: 2});
    await logAppEvent('candidate_saved', {count: 501234567, method: 'voice', name: 'Dana'});
    for (const [, params] of mockAnalyticsInstance.logEvent.mock.calls) {
      expect(params).toEqual({app_environment: 'qa'});
    }
  });
});
