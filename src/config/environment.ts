import {Platform} from 'react-native';

export type AppEnvironment = 'local' | 'qa' | 'prod';

const QA_API_URL = 'https://thematchers-backend-qa.onrender.com';
const PROD_API_URL = 'https://thematchers-backend.onrender.com';
// The Android emulator reaches the host machine through 10.0.2.2.
const LOCAL_API_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000';

const configuredEnv = process.env.APP_ENV;

export const APP_ENV: AppEnvironment =
  configuredEnv === 'prod' || configuredEnv === 'local'
    ? configuredEnv
    : 'qa';

export const IS_PROD = APP_ENV === 'prod';
export const IS_QA = APP_ENV === 'qa';
export const IS_LOCAL = APP_ENV === 'local';

export const API_BASE_URL = IS_PROD
  ? PROD_API_URL
  : IS_LOCAL
    ? LOCAL_API_URL
    : QA_API_URL;

export const ENVIRONMENT_LABEL = IS_PROD
  ? 'Production'
  : IS_LOCAL
    ? 'Local'
    : 'QA';
