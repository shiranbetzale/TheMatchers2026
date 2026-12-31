const fs = require('fs');
const os = require('os');
const path = require('path');

jest.mock('../config/firebase', () => ({
  getFirebaseApp: jest.fn(),
}));

jest.mock('../config/db', () => ({
  connectToDatabase: jest.fn(async () => ({})),
}));

jest.mock('../models/User', () => {
  const User = jest.fn(function MockUser(data) {
    Object.assign(this, data);
    this.setPassword = jest.fn();
    this.save = jest.fn(async () => this);
  });
  User.findOne = jest.fn();
  return User;
});

jest.mock('../models/DeviceToken', () => ({
  find: jest.fn(),
}));

jest.mock('../services/pushNotifications', () => ({
  sendPushNotification: jest.fn(),
}));

const {getFirebaseApp} = require('../config/firebase');
const {connectToDatabase} = require('../config/db');
const User = require('../models/User');
const DeviceToken = require('../models/DeviceToken');
const {sendPushNotification} = require('../services/pushNotifications');
const {PROD_CONFIRM_VAR} = require('./lib/scriptEnv');
const {seedAdmin} = require('./seedAdmin');
const {
  seedStoreReviewer,
  readReviewerInput,
} = require('./seedStoreReviewer');
const {sendDemoPush} = require('./sendDemoPush');

const QA_PROJECT = 'thematchers-qa';
const PROD_PROJECT = 'thematchers-39ff5';
const PROD_CONFIRM = {[PROD_CONFIRM_VAR]: PROD_PROJECT};

const ADMIN_PASSWORD = 'super-secret-admin-pass';
const REVIEW_PASSWORD = 'prod-review-pass-xyz';
const DEVICE_TOKEN = 'fcm-device-token-abcdefghijklmnop';

let backendDir;
let logSpy;
let errorSpy;

function writeEnvFiles(files) {
  for (const [name, contents] of Object.entries(files)) {
    fs.writeFileSync(path.join(backendDir, name), contents);
  }
}

function adminEnv(extra = {}) {
  return {
    APP_ENV: 'qa',
    ADMIN_FULL_NAME: 'QA Admin',
    ADMIN_PHONE: '0500000001',
    ADMIN_EMAIL: 'Admin@Example.com',
    ADMIN_PASSWORD: ADMIN_PASSWORD,
    ...extra,
  };
}

function allLogOutput() {
  return [...logSpy.mock.calls, ...errorSpy.mock.calls]
    .map(call => call.map(String).join(' '))
    .join('\n');
}

beforeEach(() => {
  jest.clearAllMocks();
  backendDir = fs.mkdtempSync(path.join(os.tmpdir(), 'seed-scripts-'));
  writeEnvFiles({
    '.env.qa': `APP_ENV=qa\nFIREBASE_PROJECT_ID=${QA_PROJECT}\n`,
    '.env.prod': `APP_ENV=prod\nFIREBASE_PROJECT_ID=${PROD_PROJECT}\n`,
  });
  getFirebaseApp.mockReturnValue({options: {projectId: QA_PROJECT}});
  User.findOne.mockReturnValue({select: jest.fn(async () => null)});
  logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
  errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  fs.rmSync(backendDir, {recursive: true, force: true});
  logSpy.mockRestore();
  errorSpy.mockRestore();
});

describe('seedAdmin environment isolation', () => {
  test('refuses to run without APP_ENV and never touches the database', async () => {
    await expect(
      seedAdmin({env: adminEnv({APP_ENV: undefined}), backendDir}),
    ).rejects.toThrow(/APP_ENV must be "qa" or "prod"/);

    expect(getFirebaseApp).not.toHaveBeenCalled();
    expect(connectToDatabase).not.toHaveBeenCalled();
    expect(User.findOne).not.toHaveBeenCalled();
  });

  test('refuses APP_ENV=local', async () => {
    await expect(
      seedAdmin({env: adminEnv({APP_ENV: 'local'}), backendDir}),
    ).rejects.toThrow(/APP_ENV must be "qa" or "prod"/);

    expect(connectToDatabase).not.toHaveBeenCalled();
  });

  test('blocks production without explicit authorization, before reading files or Firebase', async () => {
    const env = adminEnv({APP_ENV: 'prod'});

    await expect(seedAdmin({env, backendDir})).rejects.toThrow(
      /Production run blocked/,
    );

    expect(getFirebaseApp).not.toHaveBeenCalled();
    expect(connectToDatabase).not.toHaveBeenCalled();
    expect(User.findOne).not.toHaveBeenCalled();
  });

  test('blocks production when the confirmation names the QA project', async () => {
    const env = adminEnv({APP_ENV: 'prod', [PROD_CONFIRM_VAR]: QA_PROJECT});

    await expect(seedAdmin({env, backendDir})).rejects.toThrow(
      /Production run blocked/,
    );
    expect(connectToDatabase).not.toHaveBeenCalled();
  });

  test('does not treat a confirmation written in the env file as authorization', async () => {
    writeEnvFiles({
      '.env.prod': `APP_ENV=prod\n${PROD_CONFIRM_VAR}=${PROD_PROJECT}\n`,
    });

    await expect(
      seedAdmin({env: adminEnv({APP_ENV: 'prod'}), backendDir}),
    ).rejects.toThrow(/Production run blocked/);
    expect(connectToDatabase).not.toHaveBeenCalled();
  });

  test('reads the QA env file, not the shared .env', async () => {
    writeEnvFiles({
      '.env': 'FIREBASE_PROJECT_ID=thematchers-39ff5\nADMIN_EMAIL=wrong@example.com\n',
    });
    const env = adminEnv();
    getFirebaseApp.mockReturnValue({options: {projectId: QA_PROJECT}});

    await seedAdmin({env, backendDir});

    expect(env.FIREBASE_PROJECT_ID).toBe(QA_PROJECT);
    expect(env.ADMIN_EMAIL).toBe('Admin@Example.com');
  });

  test('fails fast when the Firebase config is invalid, before any user lookup', async () => {
    getFirebaseApp.mockImplementation(() => {
      throw new Error('Service account project "x" does not match FIREBASE_PROJECT_ID');
    });

    await expect(seedAdmin({env: adminEnv(), backendDir})).rejects.toThrow(
      /does not match/,
    );
    expect(connectToDatabase).not.toHaveBeenCalled();
    expect(User.findOne).not.toHaveBeenCalled();
  });

  test('refuses to write when the bound Firebase project belongs to the other environment', async () => {
    getFirebaseApp.mockReturnValue({options: {projectId: PROD_PROJECT}});

    await expect(seedAdmin({env: adminEnv(), backendDir})).rejects.toThrow(
      /does not match APP_ENV "qa"/,
    );
    expect(connectToDatabase).not.toHaveBeenCalled();
    expect(User.findOne).not.toHaveBeenCalled();
  });

  test('detects a project mismatch that appears after connecting, before writing', async () => {
    getFirebaseApp
      .mockReturnValueOnce({options: {projectId: QA_PROJECT}})
      .mockReturnValueOnce({options: {projectId: PROD_PROJECT}});

    await expect(seedAdmin({env: adminEnv(), backendDir})).rejects.toThrow(
      /does not match APP_ENV "qa"/,
    );
    expect(connectToDatabase).toHaveBeenCalledTimes(1);
    expect(User.findOne).not.toHaveBeenCalled();
  });

  test('requires all admin fields before connecting', async () => {
    await expect(
      seedAdmin({env: adminEnv({ADMIN_PASSWORD: undefined}), backendDir}),
    ).rejects.toThrow(/ADMIN_PASSWORD are required/);
    expect(connectToDatabase).not.toHaveBeenCalled();
  });

  test('seeds the admin in QA and never prints the password', async () => {
    const result = await seedAdmin({env: adminEnv(), backendDir});

    expect(result).toEqual({appEnv: 'qa'});
    expect(connectToDatabase).toHaveBeenCalledTimes(1);
    const created = User.mock.instances[0];
    expect(created.email).toBe('Admin@Example.com');
    expect(created.setPassword).toHaveBeenCalledWith(ADMIN_PASSWORD);
    expect(created.save).toHaveBeenCalledTimes(1);
    expect(allLogOutput()).not.toContain(ADMIN_PASSWORD);
  });

  test('seeds production only when authorized and bound to the prod project', async () => {
    getFirebaseApp.mockReturnValue({options: {projectId: PROD_PROJECT}});
    const env = adminEnv({APP_ENV: 'prod', ...PROD_CONFIRM});

    const result = await seedAdmin({env, backendDir});

    expect(result).toEqual({appEnv: 'prod'});
    expect(connectToDatabase).toHaveBeenCalledTimes(1);
    expect(allLogOutput()).not.toContain(ADMIN_PASSWORD);
  });
});

describe('seedStoreReviewer environment isolation', () => {
  test('never falls back to a built-in reviewer password', () => {
    expect(readReviewerInput({}).password).toBeUndefined();
    expect(readReviewerInput({STORE_REVIEW_PASSWORD: REVIEW_PASSWORD}).password).toBe(
      REVIEW_PASSWORD,
    );
  });

  test('QA also requires STORE_REVIEW_PASSWORD and does not connect without it', async () => {
    await expect(seedStoreReviewer({env: {APP_ENV: 'qa', STORE_REVIEW_ROLE: 'user'}, backendDir})).rejects.toThrow(
      /STORE_REVIEW_PASSWORD are required/,
    );
    expect(connectToDatabase).not.toHaveBeenCalled();
  });

  test('production requires an explicit STORE_REVIEW_PASSWORD and does not connect without it', async () => {
    getFirebaseApp.mockReturnValue({options: {projectId: PROD_PROJECT}});
    const env = {APP_ENV: 'prod', STORE_REVIEW_ROLE: 'user', ...PROD_CONFIRM};

    await expect(seedStoreReviewer({env, backendDir})).rejects.toThrow(
      /STORE_REVIEW_PASSWORD are required/,
    );
    expect(connectToDatabase).not.toHaveBeenCalled();
    expect(User.findOne).not.toHaveBeenCalled();
  });

  test('production blocks the reviewer seed without authorization', async () => {
    await expect(
      seedStoreReviewer({
        env: {APP_ENV: 'prod', STORE_REVIEW_PASSWORD: REVIEW_PASSWORD, STORE_REVIEW_ROLE: 'user'},
        backendDir,
      }),
    ).rejects.toThrow(/Production run blocked/);
    expect(connectToDatabase).not.toHaveBeenCalled();
  });

  test('fails fast on a Firebase project mismatch before any user lookup', async () => {
    getFirebaseApp.mockReturnValue({options: {projectId: PROD_PROJECT}});

    await expect(
      seedStoreReviewer({
        env: {APP_ENV: 'qa', STORE_REVIEW_PASSWORD: REVIEW_PASSWORD, STORE_REVIEW_ROLE: 'matchmaker', STORE_REVIEW_ISOLATED_QA: 'true'},
        backendDir,
      }),
    ).rejects.toThrow(/does not match APP_ENV "qa"/);
    expect(connectToDatabase).not.toHaveBeenCalled();
    expect(User.findOne).not.toHaveBeenCalled();
  });

  test('seeds QA with the password from the environment and never prints it', async () => {
    const result = await seedStoreReviewer({
      env: {APP_ENV: 'qa', STORE_REVIEW_PASSWORD: REVIEW_PASSWORD, STORE_REVIEW_ROLE: 'user'},
      backendDir,
    });

    expect(result).toEqual({appEnv: 'qa'});
    const created = User.mock.instances[0];
    expect(created.setPassword).toHaveBeenCalledWith(REVIEW_PASSWORD);
    expect(allLogOutput()).not.toContain(REVIEW_PASSWORD);
  });
});

describe('sendDemoPush environment isolation', () => {
  test('refuses to run without APP_ENV and never queries devices', async () => {
    await expect(
      sendDemoPush({platform: 'all', env: {}, backendDir}),
    ).rejects.toThrow(/APP_ENV must be "qa" or "prod"/);

    expect(DeviceToken.find).not.toHaveBeenCalled();
    expect(sendPushNotification).not.toHaveBeenCalled();
  });

  test('blocks production pushes without authorization', async () => {
    await expect(
      sendDemoPush({platform: 'all', env: {APP_ENV: 'prod'}, backendDir}),
    ).rejects.toThrow(/Production run blocked/);

    expect(DeviceToken.find).not.toHaveBeenCalled();
    expect(sendPushNotification).not.toHaveBeenCalled();
  });

  test('rejects an unknown platform before connecting', async () => {
    await expect(
      sendDemoPush({platform: 'web', env: {APP_ENV: 'qa'}, backendDir}),
    ).rejects.toThrow(/Platform must be one of/);

    expect(connectToDatabase).not.toHaveBeenCalled();
    expect(DeviceToken.find).not.toHaveBeenCalled();
  });

  test('sends to QA devices only after validating the QA project', async () => {
    DeviceToken.find.mockResolvedValue([
      {token: DEVICE_TOKEN, platform: 'android'},
    ]);
    sendPushNotification.mockResolvedValue({successCount: 1, failureCount: 0});

    const result = await sendDemoPush({
      platform: 'android',
      env: {APP_ENV: 'qa'},
      backendDir,
    });

    expect(connectToDatabase).toHaveBeenCalledTimes(1);
    expect(DeviceToken.find).toHaveBeenCalledWith({platform: 'android'});
    expect(sendPushNotification).toHaveBeenCalledWith(
      expect.objectContaining({tokens: [DEVICE_TOKEN]}),
    );
    expect(result).toEqual({appEnv: 'qa', successCount: 1, failureCount: 0});
    expect(allLogOutput()).not.toContain(DEVICE_TOKEN);
  });

  test('does not send when the Firebase project is wrong', async () => {
    getFirebaseApp.mockReturnValue({options: {projectId: PROD_PROJECT}});

    await expect(
      sendDemoPush({platform: 'all', env: {APP_ENV: 'qa'}, backendDir}),
    ).rejects.toThrow(/does not match APP_ENV "qa"/);

    expect(DeviceToken.find).not.toHaveBeenCalled();
    expect(sendPushNotification).not.toHaveBeenCalled();
  });
});
