const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser} = require('../testUtils/testApp');

jest.mock('../services/pushNotifications', () => ({
  sendPushNotification: jest.fn(async () => ({successCount: 1, failureCount: 0})),
}));
jest.mock('../services/meetingReminders', () => ({
  processMeetingReminders: jest.fn(async () => undefined),
}));

const request = require('supertest');
const User = require('../models/User');
const DeviceToken = require('../models/DeviceToken');
const notificationsRouter = require('./notifications');
const {sendPushNotification} = require('../services/pushNotifications');
const {processMeetingReminders} = require('../services/meetingReminders');

const app = createTestApp('/api/notifications', notificationsRouter);

beforeEach(() => {
  resetFakeFirestore();
  jest.clearAllMocks();
});

describe('POST /api/notifications/device-token', () => {
  test('registers a new device token for the current user', async () => {
    const {token, user} = await createAuthedUser(User);

    const response = await request(app)
      .post('/api/notifications/device-token')
      .set('Authorization', `Bearer ${token}`)
      .send({token: 'device-token-1', platform: 'ios'});

    expect(response.status).toBe(200);
    const tokens = await DeviceToken.find({});
    expect(tokens).toHaveLength(1);
    expect(tokens[0]).toMatchObject({token: 'device-token-1', user: user.id});
  });

  test('updates an existing token instead of duplicating it', async () => {
    const {token, user} = await createAuthedUser(User);

    await request(app)
      .post('/api/notifications/device-token')
      .set('Authorization', `Bearer ${token}`)
      .send({token: 'device-token-2', platform: 'ios'});
    await request(app)
      .post('/api/notifications/device-token')
      .set('Authorization', `Bearer ${token}`)
      .send({token: 'device-token-2', platform: 'android'});

    const tokens = await DeviceToken.find({});
    expect(tokens).toHaveLength(1);
    expect(tokens[0]).toMatchObject({platform: 'android', user: user.id});
  });

  test('rejects a missing token', async () => {
    const {token} = await createAuthedUser(User);

    const response = await request(app)
      .post('/api/notifications/device-token')
      .set('Authorization', `Bearer ${token}`)
      .send({});

    expect(response.status).toBe(400);
  });
});

describe('DELETE /api/notifications/device-token', () => {
  test('removes a token belonging to the current user', async () => {
    const {token, user} = await createAuthedUser(User);
    await DeviceToken.create({user: user.id, token: 'device-token-3'});

    const response = await request(app)
      .delete('/api/notifications/device-token')
      .set('Authorization', `Bearer ${token}`)
      .send({token: 'device-token-3'});

    expect(response.status).toBe(200);
    await expect(DeviceToken.find({})).resolves.toHaveLength(0);
  });
});

describe('POST /api/notifications/test', () => {
  test('returns 404 when the current user has no device tokens', async () => {
    const {token} = await createAuthedUser(User);

    const response = await request(app)
      .post('/api/notifications/test')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(404);
  });

  test('sends a test push to the current user\'s tokens', async () => {
    const {token, user} = await createAuthedUser(User);
    await DeviceToken.create({user: user.id, token: 'device-token-4'});

    const response = await request(app)
      .post('/api/notifications/test')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.ok).toBe(true);
    expect(sendPushNotification).toHaveBeenCalledTimes(1);
  });
});

describe('POST /api/notifications/meeting-reminders/run', () => {
  test('requires the admin role', async () => {
    const {token} = await createAuthedUser(User, {role: 'matchmaker'});

    const response = await request(app)
      .post('/api/notifications/meeting-reminders/run')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(403);
  });

  test('an admin can trigger the reminder job manually', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});

    const response = await request(app)
      .post('/api/notifications/meeting-reminders/run')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(processMeetingReminders).toHaveBeenCalledTimes(1);
  });
});
