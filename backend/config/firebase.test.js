const ORIGINAL_ENV = {...process.env};

const QA_PROJECT_ID = 'thematchers-qa';
const QA_BUCKET = 'thematchers-qa.firebasestorage.app';
const PROD_PROJECT_ID = 'thematchers-39ff5';
const PROD_BUCKET = 'thematchers-39ff5.firebasestorage.app';

function setEnv(appEnv, projectId, bucket) {
  process.env.APP_ENV = appEnv;
  process.env.FIREBASE_PROJECT_ID = projectId;
  process.env.FIREBASE_STORAGE_BUCKET = bucket;
}

function serviceAccount(projectId, overrides = {}) {
  return {
    project_id: projectId,
    client_email: `firebase-adminsdk@${projectId}.iam.gserviceaccount.com`,
    private_key: 'test-private-key',
    ...overrides,
  };
}

function serviceAccountBase64(projectId, overrides) {
  return Buffer.from(JSON.stringify(serviceAccount(projectId, overrides))).toString(
    'base64',
  );
}

// An app initialized by firebase-admin: options.credential is a
// ServiceAccountCredential exposing projectId and clientEmail.
function existingAppFor(projectId, bucket, overrides = {}) {
  return {
    options: {
      projectId,
      storageBucket: bucket,
      credential: {
        projectId,
        clientEmail: `firebase-adminsdk@${projectId}.iam.gserviceaccount.com`,
      },
      ...overrides,
    },
  };
}

function mockAdmin({apps = [], existingApp} = {}) {
  jest.doMock('firebase-admin', () => ({
    apps,
    credential: {cert: jest.fn(config => ({config}))},
    initializeApp: jest.fn(config => ({options: config})),
    app: jest.fn(() => existingApp),
  }));
}

beforeEach(() => {
  jest.resetModules();
  // doMock registrations survive resetModules, so reset to a clean admin mock
  // (no initialized apps) for every test; tests override it when needed.
  mockAdmin();
  process.env = {...ORIGINAL_ENV};
  delete process.env.APP_ENV;
  delete process.env.FIREBASE_PROJECT_ID;
  delete process.env.FIREBASE_STORAGE_BUCKET;
  delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64;
});

afterAll(() => {
  process.env = ORIGINAL_ENV;
});

describe('config/firebase missing environment variables', () => {
  test('throws when APP_ENV is missing (no production default)', () => {
    setEnv('', QA_PROJECT_ID, QA_BUCKET);
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(/APP_ENV must be "qa" or "prod"/);
  });

  test('throws when APP_ENV is local (local must never reach Firebase)', () => {
    setEnv('local', QA_PROJECT_ID, QA_BUCKET);
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(/APP_ENV must be "qa" or "prod"/);
  });

  test('throws when APP_ENV is neither qa nor prod', () => {
    setEnv('staging', QA_PROJECT_ID, QA_BUCKET);
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(/APP_ENV must be "qa" or "prod"/);
  });

  test('throws when APP_ENV is an inherited object key', () => {
    setEnv('constructor', QA_PROJECT_ID, QA_BUCKET);
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(/APP_ENV must be "qa" or "prod"/);
  });

  test('throws when FIREBASE_PROJECT_ID is missing', () => {
    setEnv('qa', '', QA_BUCKET);
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(/FIREBASE_PROJECT_ID is required/);
  });

  test('throws when FIREBASE_STORAGE_BUCKET is missing (no production fallback)', () => {
    setEnv('qa', QA_PROJECT_ID, '');
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(
      /FIREBASE_STORAGE_BUCKET is required/,
    );
  });

  test('throws when the service account is missing entirely (no ADC fallback)', () => {
    setEnv('qa', QA_PROJECT_ID, QA_BUCKET);
    mockAdmin();
    const admin = require('firebase-admin');
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(
      /Set FIREBASE_SERVICE_ACCOUNT_JSON_BASE64 or FIREBASE_SERVICE_ACCOUNT_JSON/,
    );
    expect(admin.initializeApp).not.toHaveBeenCalled();
  });

  test('throws when the service account lacks client_email or private_key', () => {
    setEnv('qa', QA_PROJECT_ID, QA_BUCKET);
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64 = Buffer.from(
      JSON.stringify({project_id: QA_PROJECT_ID}),
    ).toString('base64');
    mockAdmin();
    const admin = require('firebase-admin');
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(
      /missing: client_email, private_key/,
    );
    expect(admin.initializeApp).not.toHaveBeenCalled();
  });

  test('throws when the service account JSON is not an object', () => {
    setEnv('qa', QA_PROJECT_ID, QA_BUCKET);
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON = 'null';
    mockAdmin();
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(/must be a JSON object/);
  });
});

describe('config/firebase project and bucket mismatches', () => {
  test('throws when the project does not match APP_ENV', () => {
    setEnv('qa', PROD_PROJECT_ID, PROD_BUCKET);
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(
      /does not match APP_ENV "qa" \(expected "thematchers-qa"\)/,
    );
  });

  test('throws when the storage bucket belongs to another project', () => {
    setEnv('qa', QA_PROJECT_ID, PROD_BUCKET);
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(/does not belong to project/);
  });

  test('throws when prod project is paired with a qa bucket', () => {
    setEnv('prod', PROD_PROJECT_ID, QA_BUCKET);
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(/does not belong to project/);
  });

  test('throws when an already-initialized app points at another project', () => {
    setEnv('qa', QA_PROJECT_ID, QA_BUCKET);
    const existingApp = existingAppFor(PROD_PROJECT_ID, QA_BUCKET);
    mockAdmin({apps: [existingApp], existingApp});
    const admin = require('firebase-admin');
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(/already initialized for project/);
    expect(admin.initializeApp).not.toHaveBeenCalled();
  });

  test('throws when an already-initialized app uses another storage bucket', () => {
    setEnv('qa', QA_PROJECT_ID, QA_BUCKET);
    const existingApp = existingAppFor(QA_PROJECT_ID, PROD_BUCKET);
    mockAdmin({apps: [existingApp], existingApp});
    const admin = require('firebase-admin');
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(
      /already initialized with storage bucket "thematchers-39ff5.firebasestorage.app", not "thematchers-qa.firebasestorage.app"/,
    );
    expect(admin.initializeApp).not.toHaveBeenCalled();
  });
});

describe('config/firebase service account mismatches', () => {
  test('throws when the service account project does not match', () => {
    setEnv('prod', PROD_PROJECT_ID, PROD_BUCKET);
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64 =
      serviceAccountBase64(QA_PROJECT_ID);
    mockAdmin();
    const admin = require('firebase-admin');
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(
      /Service account project "thematchers-qa" does not match/,
    );
    expect(admin.initializeApp).not.toHaveBeenCalled();
  });

  test('throws when a qa service account is used for a qa env with a prod project', () => {
    setEnv('qa', PROD_PROJECT_ID, PROD_BUCKET);
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify(
      serviceAccount(QA_PROJECT_ID),
    );
    mockAdmin();
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(/does not match APP_ENV "qa"/);
  });

  test('throws when an already-initialized app has a credential for another project', () => {
    setEnv('qa', QA_PROJECT_ID, QA_BUCKET);
    const existingApp = existingAppFor(QA_PROJECT_ID, QA_BUCKET, {
      credential: {projectId: PROD_PROJECT_ID, clientEmail: 'x@y.z'},
    });
    mockAdmin({apps: [existingApp], existingApp});
    const admin = require('firebase-admin');
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(
      /credential belongs to project "thematchers-39ff5", not "thematchers-qa"/,
    );
    expect(admin.initializeApp).not.toHaveBeenCalled();
  });

  test('throws when an already-initialized app has no verifiable credential', () => {
    setEnv('qa', QA_PROJECT_ID, QA_BUCKET);
    const existingApp = existingAppFor(QA_PROJECT_ID, QA_BUCKET, {
      credential: undefined,
    });
    mockAdmin({apps: [existingApp], existingApp});
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(
      /without a verifiable service account credential/,
    );
  });

  test('throws a clear error when FIREBASE_SERVICE_ACCOUNT_JSON is invalid JSON', () => {
    setEnv('qa', QA_PROJECT_ID, QA_BUCKET);
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON = 'not-json';
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(
      /Invalid FIREBASE_SERVICE_ACCOUNT_JSON/,
    );
  });

  test('throws a clear error when the base64 variant decodes to invalid JSON', () => {
    setEnv('qa', QA_PROJECT_ID, QA_BUCKET);
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64 = Buffer.from(
      'not-json',
    ).toString('base64');
    const {getFirebaseApp} = require('./firebase');

    expect(() => getFirebaseApp()).toThrow(
      /Invalid FIREBASE_SERVICE_ACCOUNT_JSON_BASE64/,
    );
  });
});

describe('config/firebase credential selection', () => {
  test('prefers the base64 variant when both are set', () => {
    setEnv('qa', QA_PROJECT_ID, QA_BUCKET);
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON = 'not-json-but-unused';
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64 =
      serviceAccountBase64(QA_PROJECT_ID);
    mockAdmin();
    const admin = require('firebase-admin');
    const {getFirebaseApp} = require('./firebase');

    getFirebaseApp();

    expect(admin.credential.cert).toHaveBeenCalledWith(
      expect.objectContaining({project_id: QA_PROJECT_ID}),
    );
  });

  test('initializes prod with explicit project and bucket', () => {
    setEnv('prod', PROD_PROJECT_ID, PROD_BUCKET);
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify(
      serviceAccount(PROD_PROJECT_ID),
    );
    mockAdmin();
    const admin = require('firebase-admin');
    const {getFirebaseApp} = require('./firebase');

    getFirebaseApp();

    expect(admin.initializeApp).toHaveBeenCalledWith(
      expect.objectContaining({
        projectId: PROD_PROJECT_ID,
        storageBucket: PROD_BUCKET,
      }),
    );
  });

  test('reuses an already-initialized app whose project, bucket and credential match', () => {
    setEnv('qa', QA_PROJECT_ID, QA_BUCKET);
    const existingApp = existingAppFor(QA_PROJECT_ID, QA_BUCKET);
    mockAdmin({apps: [existingApp], existingApp});
    const admin = require('firebase-admin');
    const {getFirebaseApp} = require('./firebase');

    const result = getFirebaseApp();

    expect(result).toBe(existingApp);
    expect(admin.initializeApp).not.toHaveBeenCalled();
  });

  test('caches the app after the first successful call', () => {
    setEnv('qa', QA_PROJECT_ID, QA_BUCKET);
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify(
      serviceAccount(QA_PROJECT_ID),
    );
    mockAdmin();
    const admin = require('firebase-admin');
    const {getFirebaseApp} = require('./firebase');

    const first = getFirebaseApp();
    const second = getFirebaseApp();

    expect(second).toBe(first);
    expect(admin.initializeApp).toHaveBeenCalledTimes(1);
  });
});
