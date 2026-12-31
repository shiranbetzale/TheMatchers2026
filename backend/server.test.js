const {randomBytes} = require('crypto');

const ORIGINAL_ENV = {...process.env};

jest.mock('./config/firebase', () => ({
  getFirebaseApp: jest.fn(() => ({})),
  getFirestore: jest.fn(),
  getStorageBucket: jest.fn(),
  admin: {},
}));

jest.mock('./config/db', () => ({
  connectToDatabase: jest.fn(async () => ({})),
}));

jest.mock('./services/meetingReminders', () => ({
  startMeetingReminderScheduler: jest.fn(),
}));

function setAppEnv(appEnv) {
  if (appEnv === undefined) {
    delete process.env.APP_ENV;
  } else {
    process.env.APP_ENV = appEnv;
  }
}

function loadServer() {
  let server;
  let firebase;
  let db;
  let reminders;

  jest.isolateModules(() => {
    server = require('./server');
    firebase = require('./config/firebase');
    db = require('./config/db');
    reminders = require('./services/meetingReminders');
  });

  return {server, firebase, db, reminders};
}

beforeEach(() => {
  process.env = {
    ...ORIGINAL_ENV,
    PORT: '0',
    JWT_SECRET: randomBytes(48).toString('base64'),
    IMAGE_PATH_SECRET: randomBytes(48).toString('base64'),
  };
  delete process.env.FIREBASE_PROJECT_ID;
  delete process.env.FIREBASE_STORAGE_BUCKET;
  jest.clearAllMocks();
});

afterAll(() => {
  process.env = ORIGINAL_ENV;
});

describe('server.js APP_ENV gate', () => {
  test('refuses to start when APP_ENV is unset (no production default)', () => {
    setAppEnv(undefined);

    expect(() => loadServer()).toThrow(/APP_ENV must be "qa" or "prod"/);
  });

  test('refuses to start with APP_ENV=local, so local never reaches Firebase', () => {
    setAppEnv('local');

    expect(() => loadServer()).toThrow(/APP_ENV must be "qa" or "prod"/);
  });
});

describe('server.js startup ordering', () => {
  test('validates Firebase before connecting to the database and starting schedulers', async () => {
    setAppEnv('qa');
    const {server, firebase, db, reminders} = loadServer();

    const started = await server.start(0);

    expect(firebase.getFirebaseApp).toHaveBeenCalledTimes(1);
    expect(
      firebase.getFirebaseApp.mock.invocationCallOrder[0],
    ).toBeLessThan(db.connectToDatabase.mock.invocationCallOrder[0]);
    expect(
      db.connectToDatabase.mock.invocationCallOrder[0],
    ).toBeLessThan(reminders.startMeetingReminderScheduler.mock.invocationCallOrder[0]);

    await new Promise(resolve => started.close(resolve));
  });

  test.each(['qa', 'prod'])('does not start on %s with a weak JWT_SECRET', async appEnv => {
    setAppEnv(appEnv);
    process.env.JWT_SECRET = 'change-me';
    const {server, firebase, db, reminders} = loadServer();

    await expect(server.start(0)).rejects.toThrow(/JWT_SECRET/);

    expect(firebase.getFirebaseApp).not.toHaveBeenCalled();
    expect(db.connectToDatabase).not.toHaveBeenCalled();
    expect(reminders.startMeetingReminderScheduler).not.toHaveBeenCalled();
  });

  test('does not listen, connect or schedule when Firebase config is invalid', async () => {
    setAppEnv('prod');
    const {server, firebase, db, reminders} = loadServer();
    firebase.getFirebaseApp.mockImplementation(() => {
      throw new Error('FIREBASE_PROJECT_ID "thematchers-qa" does not match APP_ENV "prod"');
    });

    await expect(server.start(0)).rejects.toThrow(/does not match APP_ENV "prod"/);

    expect(db.connectToDatabase).not.toHaveBeenCalled();
    expect(reminders.startMeetingReminderScheduler).not.toHaveBeenCalled();
  });

  test('fails startup when the meeting reminder scheduler cannot start', async () => {
    setAppEnv('qa');
    const {server, reminders} = loadServer();
    reminders.startMeetingReminderScheduler.mockImplementation(() => {
      throw new Error('scheduler boom');
    });

    await expect(server.start(0)).rejects.toThrow('scheduler boom');
  });
});

describe('persisted request privacy', () => {
  test.each([
    ['/api/profiles/private-name?search=private-query', 'GET /api/profiles/:id', 401],
    ['/api/profiles/private-name/unknown?search=private-query', 'GET [unmatched]', 404],
  ])('uses only declared routes for %s', async (url, action, status) => {
    setAppEnv('qa');
    const addLog = jest.fn().mockResolvedValue(undefined);
    jest.doMock('./services/logStore', () => ({addLog}));
    const {server} = loadServer();
    await require('supertest')(server.app).get(url).expect(status);
    expect(addLog).toHaveBeenCalledTimes(1);
    const [entry] = addLog.mock.calls[0];
    expect(entry.action).toBe(action);
    expect(JSON.stringify(entry)).not.toMatch(/private-name|private-query|search=/);
  });
});
