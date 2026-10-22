const {resetFakeFirestore, fakeBucketFile} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser} = require('../testUtils/testApp');

const request = require('supertest');
const User = require('../models/User');
const uploadsRouter = require('./uploads');

const app = createTestApp('/api/uploads', uploadsRouter);

beforeEach(() => {
  resetFakeFirestore();
  fakeBucketFile.mockClear();
});

describe('POST /api/uploads/profile-images', () => {
  test('requires an admin or matchmaker role', async () => {
    const {token} = await createAuthedUser(User, {role: 'user'});

    const response = await request(app)
      .post('/api/uploads/profile-images')
      .set('Authorization', `Bearer ${token}`)
      .attach('images', Buffer.from('fake-image-bytes'), 'photo.jpg');

    expect(response.status).toBe(403);
  });

  test('rejects a request with no files attached', async () => {
    const {token} = await createAuthedUser(User, {role: 'matchmaker'});

    const response = await request(app)
      .post('/api/uploads/profile-images')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('missing_files');
  });

  test('uploads images to storage and returns public URLs', async () => {
    const {token} = await createAuthedUser(User, {role: 'matchmaker'});

    const response = await request(app)
      .post('/api/uploads/profile-images')
      .set('Authorization', `Bearer ${token}`)
      .attach('images', Buffer.from('fake-image-bytes'), 'photo.jpg');

    expect(response.status).toBe(201);
    expect(response.body.urls).toHaveLength(1);
    expect(response.body.urls[0]).toContain('firebasestorage.googleapis.com');
    expect(fakeBucketFile).toHaveBeenCalledTimes(1);
  });

  test('returns 503 when storage credentials are not configured', async () => {
    const {token} = await createAuthedUser(User, {role: 'matchmaker'});
    fakeBucketFile.mockImplementationOnce(() => ({
      save: jest.fn(async () => {
        const error = new Error('Could not load the default credentials');
        throw error;
      }),
    }));

    const response = await request(app)
      .post('/api/uploads/profile-images')
      .set('Authorization', `Bearer ${token}`)
      .attach('images', Buffer.from('fake-image-bytes'), 'photo.jpg');

    expect(response.status).toBe(503);
    expect(response.body.error).toBe('storage_not_configured');
  });
});
