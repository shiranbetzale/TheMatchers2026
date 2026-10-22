const ORIGINAL_ENV = {...process.env};

beforeEach(() => {
  jest.resetModules();
  process.env = {...ORIGINAL_ENV};
  delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64;
});

afterAll(() => {
  process.env = ORIGINAL_ENV;
});

describe('config/firebase credential selection', () => {
  test('throws a clear error when FIREBASE_SERVICE_ACCOUNT_JSON is invalid JSON', () => {
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON = 'not-json';
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(
      /Invalid FIREBASE_SERVICE_ACCOUNT_JSON/,
    );
  });

  test('throws a clear error when the base64 variant decodes to invalid JSON', () => {
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64 = Buffer.from(
      'not-json',
    ).toString('base64');
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(
      /Invalid FIREBASE_SERVICE_ACCOUNT_JSON_BASE64/,
    );
  });

  test('prefers the base64 variant when both are set', () => {
    const credentialJson = JSON.stringify({project_id: 'from-base64'});
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON = 'not-json-but-unused';
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64 =
      Buffer.from(credentialJson).toString('base64');

    jest.doMock('firebase-admin', () => ({
      apps: [],
      credential: {cert: jest.fn(config => ({config}))},
      initializeApp: jest.fn(config => config),
      app: jest.fn(),
    }));

    const {getFirebaseApp} = require('./firebase');
    const admin = require('firebase-admin');

    getFirebaseApp();

    expect(admin.credential.cert).toHaveBeenCalledWith({project_id: 'from-base64'});
  });

  test('falls back to application default credentials when nothing is configured', () => {
    jest.doMock('firebase-admin', () => ({
      apps: [],
      credential: {cert: jest.fn()},
      initializeApp: jest.fn(config => config),
      app: jest.fn(),
    }));

    const {getFirebaseApp} = require('./firebase');
    const admin = require('firebase-admin');

    getFirebaseApp();

    expect(admin.credential.cert).not.toHaveBeenCalled();
    expect(admin.initializeApp).toHaveBeenCalledWith(
      expect.objectContaining({storageBucket: expect.any(String)}),
    );
  });

  test('reuses an already-initialized app instead of calling initializeApp again', () => {
    const existingApp = {name: 'existing'};
    jest.doMock('firebase-admin', () => ({
      apps: [existingApp],
      credential: {cert: jest.fn()},
      initializeApp: jest.fn(),
      app: jest.fn(() => existingApp),
    }));

    const {getFirebaseApp} = require('./firebase');
    const admin = require('firebase-admin');

    const result = getFirebaseApp();

    expect(result).toBe(existingApp);
    expect(admin.initializeApp).not.toHaveBeenCalled();
  });
});
