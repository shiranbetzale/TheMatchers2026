declare module 'axios' {
  export interface InternalAxiosRequestConfig {
    skipLoader?: boolean;
    skipAuthToken?: boolean;
    silentNetworkError?: boolean;
    usesGlobalLoader?: boolean;
  }

  export interface AxiosRequestConfig {
    skipLoader?: boolean;
    skipAuthToken?: boolean;
    // A background retry does not show the network-error alert.
    silentNetworkError?: boolean;
  }
}

export {};
