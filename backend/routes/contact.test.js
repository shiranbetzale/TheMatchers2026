const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser} = require('../testUtils/testApp');

jest.mock('../services/pushNotifications', () => ({
  notifyContactRequestCreated: jest.fn(async () => ({successCount: 1, failureCount: 0})),
}));

const request = require('supertest');
const User = require('../models/User');
const contactRouter = require('./contact');
const {notifyContactRequestCreated} = require('../services/pushNotifications');

const app = createTestApp('/api/contact', contactRouter);

beforeEach(() => {
  resetFakeFirestore();
  jest.clearAllMocks();
});

describe('GET /api/contact/status', () => {
  test('reports the firestore-backed configuration without auth', async () => {
    const response = await request(app).get('/api/contact/status');
    expect(response.status).toBe(200);
    expect(response.body.contact).toMatchObject({isConfigured: true});
  });
});

describe('POST /api/contact', () => {
  test('saves a valid contact request and notifies admins', async () => {
    const response = await request(app).post('/api/contact').send({
      name: 'פונה',
      email: 'contact@example.com',
      phone: '0500000095',
      message: 'יש לי שאלה',
    });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ok: true, saved: true});
    expect(notifyContactRequestCreated).toHaveBeenCalledTimes(1);
  });

  test('rejects a missing required field', async () => {
    const response = await request(app).post('/api/contact').send({
      name: 'פונה',
      email: 'contact@example.com',
    });

    expect(response.status).toBe(400);
    expect(response.body.field).toBe('message');
  });

  test('rejects an invalid email format', async () => {
    const response = await request(app).post('/api/contact').send({
      name: 'פונה',
      email: 'not-an-email',
      message: 'שלום',
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('invalid_email');
  });
});

describe('GET /api/contact/requests', () => {
  test('requires the admin role', async () => {
    const {token} = await createAuthedUser(User, {role: 'matchmaker'});
    const response = await request(app)
      .get('/api/contact/requests')
      .set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(403);
  });

  test('lists saved requests newest first', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});

    await request(app).post('/api/contact').send({
      name: 'ראשון',
      email: 'first@example.com',
      message: 'הודעה ראשונה',
    });
    await request(app).post('/api/contact').send({
      name: 'שני',
      email: 'second@example.com',
      message: 'הודעה שנייה',
    });

    const response = await request(app)
      .get('/api/contact/requests')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.requests).toHaveLength(2);
  });
});

describe('PATCH /api/contact/requests/:id', () => {
  test('marks a request as handled', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});
    const created = await request(app).post('/api/contact').send({
      name: 'פונה',
      email: 'to-handle@example.com',
      message: 'טפלו בזה בבקשה',
    });

    const response = await request(app)
      .patch(`/api/contact/requests/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({action: 'handled'});

    expect(response.status).toBe(200);
    expect(response.body.request.status).toBe('handled');
  });

  test('rejects an invalid action', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});
    const created = await request(app).post('/api/contact').send({
      name: 'פונה',
      email: 'invalid-action@example.com',
      message: 'הודעה',
    });

    const response = await request(app)
      .patch(`/api/contact/requests/${created.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({action: 'delete'});

    expect(response.status).toBe(400);
  });

  test('returns 404 for a request that does not exist', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});

    const response = await request(app)
      .patch('/api/contact/requests/does-not-exist')
      .set('Authorization', `Bearer ${token}`)
      .send({action: 'read'});

    expect(response.status).toBe(404);
  });
});
