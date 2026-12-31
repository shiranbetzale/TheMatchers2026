import axios from 'axios';

import {API_BASE_URL, APP_ENV} from '../config/environment';
import {isNetworkError} from './api.helpers';
import './api.type';
import {loadAuthToken} from './api.authToken';
import {startLoading, stopLoading} from './api.loader';
import {showNetworkError} from './api.networkError';
import {notifyUnauthorized} from './unauthorizedRequest';
import {notifyRequestSucceeded} from './connectivity';
import {isProfileWrite, notifyProfilesChanged} from './profileChanges';

export {enableGlobalApiLoader} from './api.loader';

const REQUEST_TIMEOUT_MS = 20000;
const BACKEND_WARMUP_TIMEOUT_MS = 60000;

let backendWarmupPromise: Promise<void> | null = null;

if (__DEV__) {
  console.log('API environment:', APP_ENV, API_BASE_URL);
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
});

export const warmBackend = () => {
  if (!backendWarmupPromise) {
    backendWarmupPromise = api
      .get('/health', {
        skipLoader: true,
        skipAuthToken: true,
        timeout: BACKEND_WARMUP_TIMEOUT_MS,
      })
      .then(() => undefined)
      .catch(() => undefined)
      .finally(() => {
        backendWarmupPromise = null;
      });
  }

  return backendWarmupPromise;
};

api.interceptors.request.use(
  async config => {
    if (!config.skipLoader) {
      config.usesGlobalLoader = startLoading();
    }

    const token = config.skipAuthToken ? null : await loadAuthToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  error => {
    if (error?.config?.usesGlobalLoader) {
      stopLoading();
    }
    if (isNetworkError(error) && !error?.config?.silentNetworkError) {
      showNetworkError();
    }
    return Promise.reject(error);
  },
);

api.interceptors.response.use(
  response => {
    if (response.config.usesGlobalLoader) {
      stopLoading();
    }
    notifyRequestSucceeded();
    if (isProfileWrite(response.config.method, response.config.url)) {
      notifyProfilesChanged();
    }
    return response;
  },
  error => {
    if (error?.config?.usesGlobalLoader) {
      stopLoading();
    }
    const sentToken = Boolean(error?.config?.headers?.Authorization);
    if (
      error?.response?.status === 401 &&
      sentToken &&
      !error?.config?.skipAuthToken
    ) {
      notifyUnauthorized();
    }
    return Promise.reject(error);
  },
);

export default api;
