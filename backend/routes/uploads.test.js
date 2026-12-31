const {resetFakeFirestore, fakeBucketFile} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser} = require('../testUtils/testApp');

const request = require('supertest');
const User = require('../models/User');
const Profile = require('../models/Profile');
const uploadsRouter = require('./uploads');

const app = createTestApp('/api/uploads', uploadsRouter);

// Leading bytes of each accepted format, so the route's content check passes.
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32)]);
const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(32),
]);
const WEBP = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.from([0x24, 0x00, 0x00, 0x00]),
  Buffer.from('WEBP'),
  Buffer.alloc(32),
]);
const HEIC = Buffer.concat([
  Buffer.from([0x00, 0x00, 0x00, 0x18]),
  Buffer.from('ftypheic'),
  Buffer.alloc(32),
]);
const NOT_AN_IMAGE = Buffer.from('this is plain text, not a picture at all');

const postImages = (token, files, query = '') => {
  const req = request(app)
    .post(`/api/uploads/profile-images${query}`)
    .set('Authorization', `Bearer ${token}`);

  files.forEach(({buffer, name}) => req.attach('images', buffer, name));
  return req;
};

const savedPaths = () =>
  fakeBucketFile.mock.calls.map(([path]) => path);

// Storage paths use an opaque owner folder, and never contain the account id
// (a candidate id is a phone number).
const expectOpaquePath = (path, accountId) => {
  expect(path).toMatch(/^profile-images\/o\/[0-9a-f]{32}\//);
  expect(path).not.toContain(String(accountId));
};

let profileCounter = 0;
const createProfile = (overrides = {}) => {
  profileCounter += 1;
  return new Profile({
    fullName: `Candidate ${profileCounter}`,
    phone: `05010000${String(profileCounter).padStart(2, '0')}`,
    status: 'active',
    ...overrides,
  }).save();
};

beforeEach(() => {
  resetFakeFirestore();
  fakeBucketFile.mockClear();
});

describe('POST /api/uploads/profile-images authentication', () => {
  test('rejects requests without a valid token', async () => {
    const response = await request(app)
      .post('/api/uploads/profile-images')
      .attach('images', JPEG, 'photo.jpg');

    expect(response.status).toBe(401);
    expect(fakeBucketFile).not.toHaveBeenCalled();
  });

  test('rejects an inactive account', async () => {
    const {token} = await createAuthedUser(User, {role: 'user', isActive: false});

    const response = await postImages(token, [{buffer: JPEG, name: 'photo.jpg'}]);

    expect(response.status).toBe(401);
    expect(fakeBucketFile).not.toHaveBeenCalled();
  });
});

describe('POST /api/uploads/profile-images authorized candidate uploads', () => {
  test('lets a parent upload photos for a new profile before it is saved', async () => {
    const {user, token} = await createAuthedUser(User, {role: 'user'});

    const response = await postImages(token, [{buffer: JPEG, name: 'photo.jpg'}]);

    expect(response.status).toBe(201);
    expectOpaquePath(savedPaths()[0], user.id);
  });

  test('lets a parent upload photos for a profile it owns', async () => {
    const {user, token} = await createAuthedUser(User, {role: 'user'});
    const profile = await createProfile({ownerUserId: String(user.id)});

    const response = await postImages(
      token,
      [{buffer: JPEG, name: 'photo.jpg'}],
      `?profileId=${profile.id}`,
    );

    expect(response.status).toBe(201);
    expect(response.body.urls).toHaveLength(1);
    expectOpaquePath(savedPaths()[0], user.id);
  });

  test('lets an assigned matchmaker upload photos for its profile', async () => {
    const {user: matchmaker, token} = await createAuthedUser(User, {
      role: 'matchmaker',
    });
    const profile = await createProfile({assignedMatchmaker: String(matchmaker.id)});

    const response = await postImages(
      token,
      [{buffer: JPEG, name: 'photo.jpg'}],
      `?profileId=${profile.id}`,
    );

    expect(response.status).toBe(201);
  });

  test('lets an admin upload photos for any profile', async () => {
    const {token} = await createAuthedUser(User, {role: 'admin'});
    const profile = await createProfile({ownerUserId: 'someone-else'});

    const response = await postImages(
      token,
      [{buffer: JPEG, name: 'photo.jpg'}],
      `?profileId=${profile.id}`,
    );

    expect(response.status).toBe(201);
  });
});

describe('POST /api/uploads/profile-images unauthorized access', () => {
  test('blocks a parent from adding photos to another parent\'s profile', async () => {
    const {token} = await createAuthedUser(User, {role: 'user'});
    const other = await createAuthedUser(User, {
      role: 'user',
      phone: '0500000999',
      email: 'other-parent@example.com',
    });
    const profile = await createProfile({ownerUserId: String(other.user.id)});

    const response = await postImages(
      token,
      [{buffer: JPEG, name: 'photo.jpg'}],
      `?profileId=${profile.id}`,
    );

    expect(response.status).toBe(403);
    expect(response.body.error).toBe('profile_forbidden');
    expect(fakeBucketFile).not.toHaveBeenCalled();
  });

  test('blocks a parent from adding photos to a profile it does not own', async () => {
    const {token} = await createAuthedUser(User, {role: 'user'});
    const profile = await createProfile({});

    const response = await postImages(
      token,
      [{buffer: JPEG, name: 'photo.jpg'}],
      `?profileId=${profile.id}`,
    );

    expect(response.status).toBe(403);
    expect(fakeBucketFile).not.toHaveBeenCalled();
  });

  test('blocks a matchmaker from profiles it is not assigned to', async () => {
    const {token} = await createAuthedUser(User, {role: 'matchmaker'});
    const profile = await createProfile({assignedMatchmaker: 'another-matchmaker'});

    const response = await postImages(
      token,
      [{buffer: JPEG, name: 'photo.jpg'}],
      `?profileId=${profile.id}`,
    );

    expect(response.status).toBe(403);
    expect(fakeBucketFile).not.toHaveBeenCalled();
  });

  test('returns 404 when the target profile does not exist', async () => {
    const {token} = await createAuthedUser(User, {role: 'user'});

    const response = await postImages(
      token,
      [{buffer: JPEG, name: 'photo.jpg'}],
      '?profileId=missing-profile',
    );

    expect(response.status).toBe(404);
    expect(response.body.error).toBe('profile_not_found');
    expect(fakeBucketFile).not.toHaveBeenCalled();
  });
});

describe('POST /api/uploads/profile-images file validation', () => {
  test('rejects a request with no files attached', async () => {
    const {token} = await createAuthedUser(User, {role: 'matchmaker'});

    const response = await request(app)
      .post('/api/uploads/profile-images')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('missing_files');
  });

  test('rejects a file that is not an image, whatever its name says', async () => {
    const {token} = await createAuthedUser(User, {role: 'user'});

    const response = await postImages(token, [
      {buffer: NOT_AN_IMAGE, name: 'photo.jpg'},
    ]);

    expect(response.status).toBe(415);
    expect(response.body.error).toBe('unsupported_file_type');
    expect(fakeBucketFile).not.toHaveBeenCalled();
  });

  test('rejects a file larger than 5 MB', async () => {
    const {token} = await createAuthedUser(User, {role: 'user'});
    const tooLarge = Buffer.concat([
      Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
      Buffer.alloc(5 * 1024 * 1024),
    ]);

    const response = await postImages(token, [{buffer: tooLarge, name: 'big.jpg'}]);

    expect(response.status).toBe(413);
    expect(response.body.error).toBe('file_too_large');
    expect(fakeBucketFile).not.toHaveBeenCalled();
  });

  test('rejects more than two images in one request', async () => {
    const {token} = await createAuthedUser(User, {role: 'user'});

    const response = await postImages(token, [
      {buffer: JPEG, name: 'a.jpg'},
      {buffer: PNG, name: 'b.png'},
      {buffer: WEBP, name: 'c.webp'},
    ]);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('too_many_files');
    expect(fakeBucketFile).not.toHaveBeenCalled();
  });

  test('stores each image with the content type found in its bytes', async () => {
    const {token} = await createAuthedUser(User, {role: 'matchmaker'});
    const saves = [];
    const recordSave = path => ({
      save: jest.fn(async (buffer, options) => {
        saves.push({path, contentType: options.contentType});
      }),
    });
    fakeBucketFile
      .mockImplementationOnce(recordSave)
      .mockImplementationOnce(recordSave);

    const response = await postImages(token, [
      {buffer: PNG, name: 'misnamed.jpg'},
      {buffer: HEIC, name: 'photo.heic'},
    ]);

    expect(response.status).toBe(201);
    expect(saves.map(save => save.contentType)).toEqual(['image/png', 'image/heic']);
    expect(saves[0].path).toMatch(/\.png$/);
    expect(saves[1].path).toMatch(/\.heic$/);
  });
});

describe('POST /api/uploads/profile-images storage results', () => {
  test('uploads images to storage and returns public URLs', async () => {
    const {token} = await createAuthedUser(User, {role: 'matchmaker'});

    const response = await postImages(token, [{buffer: JPEG, name: 'photo.jpg'}]);

    expect(response.status).toBe(201);
    expect(response.body.urls).toHaveLength(1);
    // Private objects: the response carries a short-lived signed read link, and
    // no permanent download token.
    expect(response.body.urls[0]).toContain('https://signed.example/');
    expect(response.body.urls[0]).not.toContain('alt=media');
    expect(response.body.urls[0]).not.toContain('firebasestorage.googleapis.com');
    // One object is saved, and the same object is opened again to sign its read link.
    expect(fakeBucketFile).toHaveBeenCalledTimes(2);
    expect(savedPaths()[0]).toBe(savedPaths()[1]);
  });

  test('returns 503 when storage credentials are not configured', async () => {
    const {token} = await createAuthedUser(User, {role: 'matchmaker'});
    fakeBucketFile.mockImplementationOnce(() => ({
      save: jest.fn(async () => {
        throw new Error('Could not load the default credentials');
      }),
    }));

    const response = await postImages(token, [{buffer: JPEG, name: 'photo.jpg'}]);

    expect(response.status).toBe(503);
    expect(response.body.error).toBe('storage_not_configured');
  });

  test('returns upload_failed when storage fails for another reason', async () => {
    const {token} = await createAuthedUser(User, {role: 'matchmaker'});
    fakeBucketFile.mockImplementationOnce(() => ({
      save: jest.fn(async () => {
        throw new Error('quota exceeded');
      }),
    }));

    const response = await postImages(token, [{buffer: JPEG, name: 'photo.jpg'}]);

    expect(response.status).toBe(500);
    expect(response.body.error).toBe('upload_failed');
  });
});
