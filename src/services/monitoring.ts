import analytics from '@react-native-firebase/analytics';
import crashlytics from '@react-native-firebase/crashlytics';

import {APP_ENV} from '../config/environment';
import {redactForLog, scrubString} from './logRedaction';

type AnalyticsParams = Record<string, string | number | boolean | undefined>;

// Only application-defined labels can reach Firebase Analytics.
const screenNames = new Set([
  'Login',
  'MainScreen',
  'AllCardsScreen',
  'MyCardsScreen',
  'ArchiveScreen',
  'UsersList',
  'ContactRequestsScreen',
  'StatisticsScreen',
  'LogsScreen',
  'ChildrenScreen',
  'Wizard',
  'MatchCardsScreen',
  'MeetingCalendarScreen',
  'HomeScreen',
  'ContactScreen',
  'EditFormScreen',
  'RegisterUserScreen',
  'OnBoarding',
]);
const roles = new Set(['user', 'matchmaker', 'admin']);
const loginMethods = new Set(['password', 'firebase', 'voice']);

// Analytics and crash reports never carry a user id, phone number or e-mail.
// Candidate ids contain a phone number, so only the role is reported.

export const initializeMonitoring = async () => {
  try {
    await analytics().setAnalyticsCollectionEnabled(true);
    await crashlytics().setCrashlyticsCollectionEnabled(true);
    await crashlytics().setAttribute('app_environment', APP_ENV);
  } catch (error) {
    if (__DEV__) {
      console.warn('Monitoring initialization failed', redactForLog(error));
    }
  }
};

export const setMonitoringUser = async (user?: {role?: string}) => {
  try {
    await analytics().setUserId(null);
    await crashlytics().setUserId('');

    if (user?.role && roles.has(user.role)) {
      await analytics().setUserProperty('role', user.role);
      await crashlytics().setAttribute('role', user.role);
    }
  } catch (error) {
    if (__DEV__) {
      console.warn('Monitoring user setup failed', redactForLog(error));
    }
  }
};

export const logScreenView = async (screenName?: string) => {
  const cleanScreenName = String(screenName || '').trim();

  if (!screenNames.has(cleanScreenName)) {
    return;
  }

  try {
    await analytics().logScreenView({
      screen_name: cleanScreenName,
      screen_class: cleanScreenName,
    });
  } catch (error) {
    if (__DEV__) {
      console.warn('Screen analytics failed', redactForLog(error));
    }
  }
};

export const logAppEvent = async (
  eventName: string,
  params: AnalyticsParams = {},
) => {
  const safeParams: AnalyticsParams = {};
  switch (eventName) {
    case 'login_success':
      if (typeof params.method === 'string' && loginMethods.has(params.method)) {
        safeParams.method = params.method;
      }
      break;
    case 'candidate_saved':
      if (params.count === 1 || params.count === 2) {
        safeParams.count = params.count;
      }
      break;
    default:
      return;
  }

  try {
    await analytics().logEvent(eventName, {
      app_environment: APP_ENV,
      ...safeParams,
    });
  } catch (error) {
    if (__DEV__) {
      console.warn('Analytics event failed', scrubString(eventName), redactForLog(error));
    }
  }
};

export const recordAppError = (error: unknown, context?: string) => {
  try {
    const original =
      error instanceof Error ? error : new Error(String(error || 'Unknown error'));
    // Crash reports keep the scrubbed message and stack, never the raw text.
    const normalizedError = new Error(scrubString(original.message || 'Unknown error'));
    normalizedError.name = original.name;
    normalizedError.stack = scrubString(original.stack || '');

    if (context) {
      crashlytics().log(scrubString(context));
    }

    crashlytics().recordError(normalizedError);
  } catch (recordError) {
    if (__DEV__) {
      console.warn('Crashlytics record failed', redactForLog(recordError));
    }
  }
};
