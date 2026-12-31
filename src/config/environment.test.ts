describe('environment config', () => {
  const ORIGINAL_APP_ENV = process.env.APP_ENV;

  afterEach(() => {
    process.env.APP_ENV = ORIGINAL_APP_ENV;
    jest.resetModules();
  });

  test('defaults to qa when APP_ENV is unset', () => {
    delete process.env.APP_ENV;
    jest.resetModules();

    const env = require('./environment');

    expect(env.APP_ENV).toBe('qa');
    expect(env.IS_QA).toBe(true);
    expect(env.IS_PROD).toBe(false);
    expect(env.API_BASE_URL).toBe(
      'https://thematchers-backend-qa.onrender.com',
    );
    expect(env.ENVIRONMENT_LABEL).toBe('QA');
  });

  test('falls back to qa for unrecognized APP_ENV values', () => {
    process.env.APP_ENV = 'staging';
    jest.resetModules();

    const env = require('./environment');

    expect(env.APP_ENV).toBe('qa');
    expect(env.IS_PROD).toBe(false);
  });

  test('resolves to prod when APP_ENV=prod', () => {
    process.env.APP_ENV = 'prod';
    jest.resetModules();

    const env = require('./environment');

    expect(env.APP_ENV).toBe('prod');
    expect(env.IS_PROD).toBe(true);
    expect(env.IS_QA).toBe(false);
    expect(env.API_BASE_URL).toBe('https://thematchers-backend.onrender.com');
    expect(env.ENVIRONMENT_LABEL).toBe('Production');
  });

  test('resolves to local when APP_ENV=local', () => {
    process.env.APP_ENV = 'local';
    jest.resetModules();

    const env = require('./environment');

    expect(env.APP_ENV).toBe('local');
    expect(env.IS_LOCAL).toBe(true);
    expect(env.IS_QA).toBe(false);
    expect(env.IS_PROD).toBe(false);
    expect(env.API_BASE_URL).toBe('http://localhost:4000');
    expect(env.ENVIRONMENT_LABEL).toBe('Local');
  });
  describe('release bundles', () => {
    const ORIGINAL_DEV = (globalThis as {__DEV__?: boolean}).__DEV__;

    beforeEach(() => {
      (globalThis as {__DEV__?: boolean}).__DEV__ = false;
    });

    afterEach(() => {
      (globalThis as {__DEV__?: boolean}).__DEV__ = ORIGINAL_DEV;
    });

    test('refuse to start without APP_ENV, instead of defaulting to QA', () => {
      delete process.env.APP_ENV;
      jest.resetModules();

      expect(() => require('./environment')).toThrow(/APP_ENV must be "qa" or "prod"/);
    });

    test('refuse an unknown APP_ENV value', () => {
      process.env.APP_ENV = 'staging';
      jest.resetModules();

      expect(() => require('./environment')).toThrow(/got "staging"/);
    });

    test('accept an explicit prod build', () => {
      process.env.APP_ENV = 'prod';
      jest.resetModules();

      expect(require('./environment').API_BASE_URL).toBe(
        'https://thematchers-backend.onrender.com',
      );
    });
  });
});
