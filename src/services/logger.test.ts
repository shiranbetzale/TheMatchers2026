import {installConsoleRedaction} from './logger';

describe('installConsoleRedaction', () => {
  const originals = {
    log: console.log,
    warn: console.warn,
    error: console.error,
  };
  let received: {warn: unknown[][]; error: unknown[][]; log: unknown[][]};

  beforeAll(() => {
    received = {warn: [], error: [], log: []};
    // Replace the underlying output first, so the installed wrapper forwards to it.
    console.warn = (...args: unknown[]) => {
      received.warn.push(args);
    };
    console.error = (...args: unknown[]) => {
      received.error.push(args);
    };
    console.log = (...args: unknown[]) => {
      received.log.push(args);
    };
    installConsoleRedaction();
    installConsoleRedaction();
  });

  afterAll(() => {
    console.log = originals.log;
    console.warn = originals.warn;
    console.error = originals.error;
  });

  beforeEach(() => {
    received.warn = [];
    received.error = [];
    received.log = [];
  });

  test('redacts strings and error objects passed to warn and error', () => {
    console.warn('Failed for 0501234567');
    console.error('Request failed', new Error('bad token eyJhbGciOi.eyJzdWIi.sig'));

    expect(JSON.stringify(received.warn)).not.toMatch(/0501234567/);
    expect(JSON.stringify(received.error)).not.toMatch(/eyJhbGciOi/);
    expect(JSON.stringify(received.error)).toContain('[JWT]');
  });

  test('redacts sensitive keys of objects logged to warn', () => {
    console.warn('Login', {password: 'p', email: 'dana@example.test', ok: true});

    expect(received.warn[0][1]).toEqual({password: '[REDACTED]', email: '[REDACTED]', ok: true});
  });

  test('plain debug output is dropped outside development builds', () => {
    const previous = (global as {__DEV__?: boolean}).__DEV__;
    (global as {__DEV__?: boolean}).__DEV__ = false;
    try {
      console.log('secret 0501234567');
      expect(received.log).toHaveLength(0);
    } finally {
      (global as {__DEV__?: boolean}).__DEV__ = previous;
    }
  });
});
