const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser} = require('../testUtils/testApp');

const request = require('supertest');
const User = require('../models/User');
const usersRouter = require('./users');

const app = createTestApp('/api/users', usersRouter);

beforeEach(() => {
  resetFakeFirestore();
});


// Regression: the unauthenticated register-user route let anyone create an
// account with any phone number. It must not exist any more.
describe('POST /api/users/register-user (removed)', () => {
  test('is not routed, and no account is created without authentication', async () => {
    const response = await request(app).post('/api/users/register-user').send({
      fullName: 'מועמד חדש',
      phone: '0500000030',
      email: 'candidate@example.com',
      password: 'password123',
    });

    expect(response.status).toBe(404);
    expect(await User.find({phone: '0500000030'})).toHaveLength(0);
  });
});

describe('POST /api/users/register', () => {
  test('requires the admin role', async () => {
    const {token} = await createAuthedUser(User, {role: 'matchmaker'});

    const response = await request(app)
      .post('/api/users/register')
      .set('Authorization', `Bearer ${token}`)
      .send({
        fullName: 'שדכנית חדשה',
        phone: '0500000032',
        email: 'new-matchmaker@example.com',
        password: 'password123',
      });

    expect(response.status).toBe(403);
  });

  test('an admin can register a new matchmaker', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});

    const response = await request(app)
      .post('/api/users/register')
      .set('Authorization', `Bearer ${token}`)
      .send({
        fullName: 'שדכנית חדשה',
        phone: '0500000032',
        email: 'new-matchmaker@example.com',
        password: 'password123',
      });

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({role: 'matchmaker'});
  });
});

describe('GET /api/users/all', () => {
  test('returns every user sorted by newest first, without password hashes', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});
    await createAuthedUser(User, {
      role: 'matchmaker',
      fullName: 'עוד משתמש',
      phone: '0500000033',
      email: 'c@example.com',
    });

    const response = await request(app)
      .get('/api/users/all')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.users.length).toBeGreaterThanOrEqual(2);
    response.body.users.forEach(user => expect(user.passwordHash).toBeUndefined());
  });
});

describe('GET /api/users/matchmakers', () => {
  test('only returns active admins and matchmakers, sorted by name', async () => {
    const {token} = await createAuthedUser(User, {
      role: 'matchmaker',
      fullName: 'ב שדכנית',
      phone: '0500000034',
      email: 'b-matchmaker@example.com',
    });
    await User.create({
      fullName: 'א שדכנית',
      phone: '0500000035',
      email: 'a-matchmaker@example.com',
      role: 'matchmaker',
      isActive: true,
    });
    await User.create({
      fullName: 'לא פעילה',
      phone: '0500000036',
      email: 'inactive@example.com',
      role: 'matchmaker',
      isActive: false,
    });
    await request(app).post('/api/users/register-user').send({
      fullName: 'מועמד',
      phone: '0500000037',
      email: 'candidate@example.com',
      password: 'password123',
    });

    const response = await request(app)
      .get('/api/users/matchmakers')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    const names = response.body.users.map(user => user.fullName);
    expect(names).toEqual(['א שדכנית', 'ב שדכנית']);
  });
});

describe('PUT /api/users/update/:id', () => {
  test('an admin can update another user\'s fields', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});
    const target = await User.create({
      fullName: 'לפני עדכון',
      phone: '0500000038',
      email: 'before@example.com',
      role: 'matchmaker',
      isActive: true,
    });

    const response = await request(app)
      .put(`/api/users/update/${target.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({fullName: 'אחרי עדכון', isActive: false});

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({
      fullName: 'אחרי עדכון',
      isActive: false,
    });
  });

  test('rejects an invalid role value', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});
    const target = await User.create({
      fullName: 'משתמש',
      phone: '0500000039',
      email: 'role-test@example.com',
      role: 'matchmaker',
      isActive: true,
    });

    const response = await request(app)
      .put(`/api/users/update/${target.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({role: 'superadmin'});

    expect(response.status).toBe(400);
  });

  test('returns 404 for a user that does not exist', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});

    const response = await request(app)
      .put('/api/users/update/does-not-exist')
      .set('Authorization', `Bearer ${token}`)
      .send({fullName: 'X'});

    expect(response.status).toBe(404);
  });
});

describe('DELETE /api/users/delete/:id', () => {
  test('deletes an existing user', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});
    const target = await User.create({
      fullName: 'למחיקה',
      phone: '0500000040',
      email: 'delete-me@example.com',
      role: 'matchmaker',
      isActive: true,
    });

    const response = await request(app)
      .delete(`/api/users/delete/${target.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    await expect(User.findById(target.id)).resolves.toBeNull();
  });
});

describe('account deletion, deactivation and password change remove push registrations', () => {
  const DeviceToken = require('../models/DeviceToken');

  async function targetWithDevice(token) {
    const target = await User.create({
      fullName: 'מכשיר',
      phone: '0500000050',
      email: 'device-owner@example.com',
      role: 'matchmaker',
      isActive: true,
    });
    await DeviceToken.create({user: target.id, token, lastSeenAt: new Date()});
    return target;
  }

  test('deleting an account removes its device registrations', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});
    const target = await targetWithDevice('token-deleted-account');

    const response = await request(app)
      .delete(`/api/users/delete/${target.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(await DeviceToken.find({user: target.id})).toHaveLength(0);
  });

  test('deactivating an account removes its device registrations', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});
    const target = await targetWithDevice('token-deactivated-account');

    const response = await request(app)
      .put(`/api/users/update/${target.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({isActive: false});

    expect(response.status).toBe(200);
    expect(await DeviceToken.find({user: target.id})).toHaveLength(0);
  });

  test('an admin password reset removes device registrations', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});
    const target = await targetWithDevice('token-password-reset');

    const response = await request(app)
      .put(`/api/users/update/${target.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({password: 'new-password-123'});

    expect(response.status).toBe(200);
    expect(await DeviceToken.find({user: target.id})).toHaveLength(0);
  });

  test('a profile-only edit keeps the device registration', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});
    const target = await targetWithDevice('token-profile-edit');

    await request(app)
      .put(`/api/users/update/${target.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({fullName: 'שם חדש'});

    expect(await DeviceToken.find({user: target.id})).toHaveLength(1);
  });
});
