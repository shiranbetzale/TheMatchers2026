const fs = require('fs');
const os = require('os');
const path = require('path');

jest.mock('../../config/firebase', () => ({
  getFirebaseApp: jest.fn(),
}));

jest.mock('../../config/db', () => ({
  connectToDatabase: jest.fn(async () => ({})),
}));

const {getFirebaseApp} = require('../../config/firebase');
const {connectToDatabase} = require('../../config/db');
const {
  PROD_CONFIRM_VAR,
  resolveAppEnv,
  assertProdAuthorized,
  loadScriptEnvironment,
  assertFirebaseTarget,
  connectVerifiedDatabase,
  runScriptCli,
} = require('./scriptEnv');

const PROD_PROJECT = 'thematchers-39ff5';
const QA_PROJECT = 'thematchers-qa';

let backendDir;

function writeEnvFiles(files) {
  for (const [name, contents] of Object.entries(files)) {
    fs.writeFileSync(path.join(backendDir, name), contents);
  }
}

beforeEach(() => {
  jest.clearAllMocks();
  backendDir = fs.mkdtempSync(path.join(os.tmpdir(), 'scriptenv-'));
  getFirebaseApp.mockReturnValue({options: {projectId: QA_PROJECT}});
});

afterEach(() => {
  fs.rmSync(backendDir, {recursive: true, force: true});
  delete process.exitCode;
});

describe('resolveAppEnv', () => {
  test.each(['qa', 'prod'])('accepts %s', value => {
    expect(resolveAppEnv(value)).toBe(value);
  });

  test.each([undefined, '', 'local', 'QA', 'production', 'constructor'])(
    'rejects %p so no default environment is ever chosen',
    value => {
      expect(() => resolveAppEnv(value)).toThrow(
        /APP_ENV must be "qa" or "prod"/,
      );
    },
  );
});

describe('assertProdAuthorized', () => {
  test('never blocks qa', () => {
    expect(() => assertProdAuthorized('qa', {})).not.toThrow();
  });

  test('blocks prod when the confirmation is missing', () => {
    expect(() => assertProdAuthorized('prod', {})).toThrow(
      /Production run blocked/,
    );
  });

  test('blocks prod when the confirmation names the wrong project', () => {
    expect(() =>
      assertProdAuthorized('prod', {[PROD_CONFIRM_VAR]: QA_PROJECT}),
    ).toThrow(/Production run blocked/);
  });

  test('allows prod only with the exact prod project id', () => {
    expect(() =>
      assertProdAuthorized('prod', {[PROD_CONFIRM_VAR]: PROD_PROJECT}),
    ).not.toThrow();
  });
});

describe('loadScriptEnvironment', () => {
  test('loads only backend/.env.<APP_ENV> and never the shared .env', () => {
    writeEnvFiles({
      '.env': 'FIREBASE_PROJECT_ID=thematchers-39ff5\nSHARED_ONLY=yes\n',
      '.env.qa': `FIREBASE_PROJECT_ID=${QA_PROJECT}\nQA_ONLY=yes\n`,
    });
    const env = {APP_ENV: 'qa'};

    loadScriptEnvironment({env, backendDir});

    expect(env.FIREBASE_PROJECT_ID).toBe(QA_PROJECT);
    expect(env.QA_ONLY).toBe('yes');
    expect(env.SHARED_ONLY).toBeUndefined();
  });

  test('fails when the environment file is missing, without falling back to .env', () => {
    writeEnvFiles({'.env': 'FIREBASE_PROJECT_ID=thematchers-39ff5\n'});
    const env = {APP_ENV: 'qa'};

    expect(() => loadScriptEnvironment({env, backendDir})).toThrow(
      /\.env\.qa is missing/,
    );
    expect(env.FIREBASE_PROJECT_ID).toBeUndefined();
  });

  test('does not override variables already set in the process environment', () => {
    writeEnvFiles({'.env.qa': 'FIREBASE_PROJECT_ID=from-file\n'});
    const env = {APP_ENV: 'qa', FIREBASE_PROJECT_ID: QA_PROJECT};

    loadScriptEnvironment({env, backendDir});

    expect(env.FIREBASE_PROJECT_ID).toBe(QA_PROJECT);
  });

  test('refuses an environment file that declares a different APP_ENV', () => {
    writeEnvFiles({'.env.qa': 'APP_ENV=prod\n'});

    expect(() =>
      loadScriptEnvironment({env: {APP_ENV: 'qa'}, backendDir}),
    ).toThrow(/sets APP_ENV "prod", but the command requested "qa"/);
  });

  test('checks prod authorization before reading any file', () => {
    // No .env.prod exists. The error must be the authorization error, which
    // proves the file was never opened.
    expect(() =>
      loadScriptEnvironment({env: {APP_ENV: 'prod'}, backendDir}),
    ).toThrow(/Production run blocked/);
  });

  test('cannot be authorized by a value written in the environment file', () => {
    writeEnvFiles({
      '.env.prod': `APP_ENV=prod\n${PROD_CONFIRM_VAR}=${PROD_PROJECT}\n`,
    });

    expect(() =>
      loadScriptEnvironment({env: {APP_ENV: 'prod'}, backendDir}),
    ).toThrow(/Production run blocked/);
  });

  test('loads prod when authorized on the command line', () => {
    writeEnvFiles({'.env.prod': 'FIREBASE_PROJECT_ID=thematchers-39ff5\n'});
    const env = {APP_ENV: 'prod', [PROD_CONFIRM_VAR]: PROD_PROJECT};

    expect(loadScriptEnvironment({env, backendDir})).toBe('prod');
    expect(env.FIREBASE_PROJECT_ID).toBe(PROD_PROJECT);
  });
});

describe('assertFirebaseTarget', () => {
  test('returns the app when its project matches APP_ENV', () => {
    const app = {options: {projectId: PROD_PROJECT}};
    getFirebaseApp.mockReturnValue(app);

    expect(assertFirebaseTarget('prod')).toBe(app);
  });

  test('throws when the bound project belongs to the other environment', () => {
    getFirebaseApp.mockReturnValue({options: {projectId: QA_PROJECT}});

    expect(() => assertFirebaseTarget('prod')).toThrow(
      /does not match APP_ENV "prod" \(expected "thematchers-39ff5"\)/,
    );
  });

  test('throws when the app has no project id', () => {
    getFirebaseApp.mockReturnValue({options: {}});

    expect(() => assertFirebaseTarget('qa')).toThrow(/does not match/);
  });
});

describe('connectVerifiedDatabase', () => {
  test('validates Firebase before connecting and again after connecting', async () => {
    await connectVerifiedDatabase('qa');

    expect(getFirebaseApp.mock.invocationCallOrder[0]).toBeLessThan(
      connectToDatabase.mock.invocationCallOrder[0],
    );
    expect(getFirebaseApp).toHaveBeenCalledTimes(2);
    expect(connectToDatabase.mock.invocationCallOrder[0]).toBeLessThan(
      getFirebaseApp.mock.invocationCallOrder[1],
    );
  });

  test('never connects when Firebase validation fails', async () => {
    getFirebaseApp.mockImplementation(() => {
      throw new Error('FIREBASE_PROJECT_ID "thematchers-qa" does not match APP_ENV "prod"');
    });

    await expect(connectVerifiedDatabase('prod')).rejects.toThrow(
      /does not match APP_ENV "prod"/,
    );
    expect(connectToDatabase).not.toHaveBeenCalled();
  });

  test('reports a mismatch that appears after connecting', async () => {
    getFirebaseApp
      .mockReturnValueOnce({options: {projectId: QA_PROJECT}})
      .mockReturnValueOnce({options: {projectId: PROD_PROJECT}});

    await expect(connectVerifiedDatabase('qa')).rejects.toThrow(
      /does not match APP_ENV "qa"/,
    );
    expect(connectToDatabase).toHaveBeenCalledTimes(1);
  });
});

describe('runScriptCli', () => {
  test('prints only the error message and sets a failing exit code', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    runScriptCli(async () => {
      throw new Error('boom');
    }, 'Failed to test');

    await new Promise(resolve => setImmediate(resolve));

    expect(errorSpy).toHaveBeenCalledWith('Failed to test: boom');
    expect(process.exitCode).toBe(1);
    errorSpy.mockRestore();
  });
});
