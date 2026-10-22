declare module 'axios' {
  export interface InternalAxiosRequestConfig {
    skipLoader?: boolean;
    skipAuthToken?: boolean;
    usesGlobalLoader?: boolean;
  }

  export interface AxiosRequestConfig {
    skipLoader?: boolean;
    skipAuthToken?: boolean;
  }
}

export {};
