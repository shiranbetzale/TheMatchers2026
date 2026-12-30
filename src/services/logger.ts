import {redactForLog, scrubString} from './logRedaction';

// Installed once at app start. Every console call in the app passes through
// the redactor, so no screen or service can log a token, phone number or
// name by accident. In production builds, debug output is dropped, and warn
// and error output is kept, redacted.
let installed = false;

const render = (args: unknown[]) =>
  args.map(arg => (typeof arg === 'string' ? scrubString(arg) : redactForLog(arg)));

export const installConsoleRedaction = () => {
  if (installed) {
    return;
  }

  installed = true;

  const original = {
    log: console.log,
    info: console.info,
    debug: console.debug,
    warn: console.warn,
    error: console.error,
  };

  console.log = (...args: unknown[]) => {
    if (__DEV__) {
      original.log(...render(args));
    }
  };
  console.info = (...args: unknown[]) => {
    if (__DEV__) {
      original.info(...render(args));
    }
  };
  console.debug = (...args: unknown[]) => {
    if (__DEV__) {
      original.debug(...render(args));
    }
  };
  console.warn = (...args: unknown[]) => original.warn(...render(args));
  console.error = (...args: unknown[]) => original.error(...render(args));
};
