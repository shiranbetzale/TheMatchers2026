import {hideGlobalLoader, showGlobalLoader} from '../utils/LoadingManager';

let activeRequests = 0;
let isLoaderVisible = false;
let isGlobalLoaderEnabled = false;

export const enableGlobalApiLoader = () => {
  isGlobalLoaderEnabled = true;
};

export const startLoading = () => {
  activeRequests += 1;

  if (!isGlobalLoaderEnabled || isLoaderVisible) {
    return true;
  }

  isLoaderVisible = true;
  showGlobalLoader();
  return true;
};

export const stopLoading = () => {
  activeRequests = Math.max(activeRequests - 1, 0);

  if (activeRequests !== 0) {
    return;
  }

  if (isLoaderVisible) {
    isLoaderVisible = false;
    hideGlobalLoader();
  }
};
