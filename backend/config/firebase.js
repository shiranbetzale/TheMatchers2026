const admin = require('firebase-admin');

let firebaseApp;

const EXPECTED_PROJECT_IDS = {
  qa: 'thematchers-qa',
  prod: 'thematchers-39ff5',
};

function configError(message) {
  const error = new Error(message);
  error.code = 'firebase_config_error';
  return error;
}

function getAppEnv() {
  const appEnv = process.env.APP_ENV;

  if (!Object.prototype.hasOwnProperty.call(EXPECTED_PROJECT_IDS, appEnv)) {
    throw configError(
      `APP_ENV must be "qa" or "prod" (got "${appEnv || ''}").`,
    );
  }

  return appEnv;
}

function requireEnv(name) {
  const value = (process.env[name] || '').trim();

  if (!value) {
    throw configError(`${name} is required.`);
  }

  return value;
}

function assertProjectMatchesEnv(appEnv, projectId) {
  const expectedProjectId = EXPECTED_PROJECT_IDS[appEnv];

  if (projectId !== expectedProjectId) {
    throw configError(
      `FIREBASE_PROJECT_ID "${projectId}" does not match APP_ENV "${appEnv}" (expected "${expectedProjectId}").`,
    );
  }
}

function assertBucketBelongsToProject(storageBucket, projectId) {
  const allowedBuckets = [
    `${projectId}.firebasestorage.app`,
    `${projectId}.appspot.com`,
  ];

  if (!allowedBuckets.includes(storageBucket)) {
    throw configError(
      `FIREBASE_STORAGE_BUCKET "${storageBucket}" does not belong to project "${projectId}".`,
    );
  }
}

function parseServiceAccountJson(value, sourceName) {
  try {
    return JSON.parse(value);
  } catch (error) {
    const parseError = new Error(
      `Invalid ${sourceName}. Check that the value is the full Firebase service account JSON.`,
    );
    parseError.cause = error;
    parseError.code = 'invalid_firebase_service_account';
    throw parseError;
  }
}

function loadServiceAccount() {
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const serviceAccountJsonBase64 =
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64;

  let serviceAccount;

  if (serviceAccountJsonBase64) {
    const decodedServiceAccountJson = Buffer.from(
      serviceAccountJsonBase64,
      'base64',
    ).toString('utf8');

    serviceAccount = parseServiceAccountJson(
      decodedServiceAccountJson,
      'FIREBASE_SERVICE_ACCOUNT_JSON_BASE64',
    );
  } else if (serviceAccountJson) {
    serviceAccount = parseServiceAccountJson(
      serviceAccountJson,
      'FIREBASE_SERVICE_ACCOUNT_JSON',
    );
  } else {
    // No Application Default Credentials fallback: a service account is required.
    throw configError(
      'Set FIREBASE_SERVICE_ACCOUNT_JSON_BASE64 or FIREBASE_SERVICE_ACCOUNT_JSON.',
    );
  }

  if (!serviceAccount || typeof serviceAccount !== 'object') {
    throw configError('Firebase service account must be a JSON object.');
  }

  const missingFields = ['project_id', 'client_email', 'private_key'].filter(
    field => !serviceAccount[field],
  );

  if (missingFields.length) {
    throw configError(
      `Firebase service account is missing: ${missingFields.join(', ')}.`,
    );
  }

  return serviceAccount;
}

function assertServiceAccountMatchesProject(serviceAccount, projectId) {
  if (serviceAccount.project_id !== projectId) {
    throw configError(
      `Service account project "${serviceAccount.project_id}" does not match FIREBASE_PROJECT_ID "${projectId}".`,
    );
  }
}

// Reusing an app initialized elsewhere is only allowed when its project, bucket
// and service account can be checked against the configured values. Its
// credential is a ServiceAccountCredential exposing projectId/clientEmail.
function assertExistingAppMatches(existingApp, {projectId, storageBucket}) {
  const options = (existingApp && existingApp.options) || {};

  if (options.projectId !== projectId) {
    throw configError(
      `Firebase app is already initialized for project "${options.projectId}", not "${projectId}".`,
    );
  }

  if (options.storageBucket !== storageBucket) {
    throw configError(
      `Firebase app is already initialized with storage bucket "${options.storageBucket}", not "${storageBucket}".`,
    );
  }

  const credential = options.credential;

  if (!credential || !credential.clientEmail || !credential.projectId) {
    throw configError(
      'Firebase app is already initialized without a verifiable service account credential.',
    );
  }

  if (credential.projectId !== projectId) {
    throw configError(
      `Firebase app credential belongs to project "${credential.projectId}", not "${projectId}".`,
    );
  }
}

function getFirebaseApp() {
  if (firebaseApp) return firebaseApp;

  const appEnv = getAppEnv();
  const projectId = requireEnv('FIREBASE_PROJECT_ID');
  const storageBucket = requireEnv('FIREBASE_STORAGE_BUCKET');

  assertProjectMatchesEnv(appEnv, projectId);
  assertBucketBelongsToProject(storageBucket, projectId);

  if (admin.apps.length) {
    // Validate before reusing: fail fast instead of serving the wrong project.
    const existingApp = admin.app();
    assertExistingAppMatches(existingApp, {projectId, storageBucket});

    firebaseApp = existingApp;
    return firebaseApp;
  }

  const serviceAccount = loadServiceAccount();
  assertServiceAccountMatchesProject(serviceAccount, projectId);

  firebaseApp = admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId,
    storageBucket,
  });

  return firebaseApp;
}

function getFirestore() {
  return admin.firestore(getFirebaseApp());
}

function getStorageBucket() {
  return admin.storage(getFirebaseApp()).bucket();
}

module.exports = {
  admin,
  getFirebaseApp,
  getFirestore,
  getStorageBucket,
};
