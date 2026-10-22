import {showGlobalError} from '../utils/MessageManager';

const NETWORK_ERROR_DEBOUNCE_MS = 3000;

let lastNetworkErrorAt = 0;

export const showNetworkError = () => {
  const now = Date.now();

  if (now - lastNetworkErrorAt < NETWORK_ERROR_DEBOUNCE_MS) {
    return;
  }

  lastNetworkErrorAt = now;
  showGlobalError('noInternetConnection');
};
