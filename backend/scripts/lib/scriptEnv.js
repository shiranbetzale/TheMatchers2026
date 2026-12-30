const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const {getFirebaseApp} = require('../../config/firebase');
const {connectToDatabase} = require('../../config/db');

const DEFAULT_BACKEND_DIR = path.resolve(__dirname, '..', '..');

const EXPECTED_PROJECT_IDS = {
  qa: 'thematchers-qa',
  prod: 'thematchers-39ff5',
};

// Production writes need this variable set to the prod project id on the
// command line (see package.json seed:*:prod). It is read from the process
// environment only, never from a .env file, so it cannot be granted by a file.
const PROD_CONFIRM_VAR = 'CONFIRM_PROD_SEED';

function scriptConfigError(message) {
  const error = new Error(message);
  error.code = 'script_config_error';
  return error;
}

function resolveAppEnv(value) {
  if (!Object.prototype.hasOwnProperty.call(EXPECTED_PROJECT_IDS, value)) {
    throw scriptConfigError(
      `APP_ENV must be "qa" or "prod" (got "${value || ''}").`,
    );
  }

  return value;
}

// Fails before any file is read when a production run is not explicitly
// authorized, so a prod seed can never happen by accident.
function assertProdAuthorized(appEnv, env) {
  if (appEnv !== 'prod') return;

  const expected = EXPECTED_PROJECT_IDS.prod;

  if (env[PROD_CONFIRM_VAR] !== expected) {
    throw scriptConfigError(
      `Production run blocked. Set ${PROD_CONFIRM_VAR}=${expected} on the command line to authorize it against project "${expected}".`,
    );
  }
}

// Loads backend/.env.<APP_ENV> only. The shared backend/.env is never read,
// because it has no environment marker and could point at either project.
// Variables already set in the process environment are not overridden.
function loadScriptEnvironment({
  env = process.env,
  backendDir = DEFAULT_BACKEND_DIR,
} = {}) {
  const appEnv = resolveAppEnv(env.APP_ENV);

  assertProdAuthorized(appEnv, env);

  const fileName = `.env.${appEnv}`;
  const filePath = path.join(backendDir, fileName);

  if (!fs.existsSync(filePath)) {
    throw scriptConfigError(
      `${fileName} is missing. Create it before running this script for APP_ENV "${appEnv}".`,
    );
  }

  const values = dotenv.parse(fs.readFileSync(filePath));

  if (values.APP_ENV !== undefined && values.APP_ENV !== appEnv) {
    throw scriptConfigError(
      `${fileName} sets APP_ENV "${values.APP_ENV}", but the command requested "${appEnv}".`,
    );
  }

  for (const [key, value] of Object.entries(values)) {
    if (env[key] === undefined) {
      env[key] = value;
    }
  }

  return appEnv;
}

// Uses the same strict validation as the server (APP_ENV, project id, storage
// bucket, service account) and then checks the project the app is bound to.
// Must run before any database read or write.
function assertFirebaseTarget(appEnv) {
  const app = getFirebaseApp();
  const projectId = app && app.options ? app.options.projectId : undefined;
  const expected = EXPECTED_PROJECT_IDS[appEnv];

  if (projectId !== expected) {
    throw scriptConfigError(
      `Firebase project "${projectId}" does not match APP_ENV "${appEnv}" (expected "${expected}").`,
    );
  }

  return app;
}

// Validates the Firebase target, connects, and validates again. The Firestore
// instance used by the models is created from the same validated app.
async function connectVerifiedDatabase(appEnv) {
  assertFirebaseTarget(appEnv);
  await connectToDatabase();
  assertFirebaseTarget(appEnv);
}

// Prints only the error message: never the stack or the environment values.
function runScriptCli(main, failureMessage) {
  main().catch(error => {
    console.error(`${failureMessage}: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = {
  DEFAULT_BACKEND_DIR,
  EXPECTED_PROJECT_IDS,
  PROD_CONFIRM_VAR,
  resolveAppEnv,
  assertProdAuthorized,
  loadScriptEnvironment,
  assertFirebaseTarget,
  connectVerifiedDatabase,
  runScriptCli,
};
