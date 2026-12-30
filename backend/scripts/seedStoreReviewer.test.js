jest.mock('../services/pushNotifications', () => ({
  notifyProfileCreated: jest.fn(async () => undefined),
}));
const {
  fakeAdminAuth,
  resetFakeFirestore,
} = require('../testUtils/mockFirebaseConfig');
jest.mock('../config/db', () => ({connectToDatabase: jest.fn()}));
const {connectToDatabase} = require('../config/db');
const {getFirebaseApp} = require('../config/firebase');
const {createTestApp} = require('../testUtils/testApp');
const request = require('supertest');
const User = require('../models/User');
const Profile = require('../models/Profile');
const auth = createTestApp('/auth', require('../routes/auth'));
const profiles = createTestApp('/profiles', require('../routes/profiles'));
const fs = require('fs');
const os = require('os');
const path = require('path');
const {
  readReviewerInput,
  seedStoreReviewer,
  REVIEWER_ROLE,
} = require('./seedStoreReviewer');

const QA_PROJECT = 'thematchers-qa';
const base = {
  APP_ENV: 'qa',
  STORE_REVIEW_PASSWORD: 'reviewer-password-1',
  STORE_REVIEW_ROLE: 'user',
};

let backendDir;

beforeEach(() => {
  jest.clearAllMocks();
  resetFakeFirestore();
  getFirebaseApp.mockReturnValue({options: {projectId: QA_PROJECT}});
  backendDir = fs.mkdtempSync(path.join(os.tmpdir(), 'store-reviewer-role-'));
  fs.writeFileSync(path.join(backendDir, '.env.prod'), 'APP_ENV=prod\n');
  fs.writeFileSync(
    path.join(backendDir, '.env.qa'),
    `APP_ENV=qa\nFIREBASE_PROJECT_ID=${QA_PROJECT}\n`,
  );
});

afterEach(() => {
  fs.rmSync(backendDir, {recursive: true, force: true});
});

describe('store reviewer configuration', () => {
  test('has no default role', () => {
    expect(readReviewerInput({STORE_REVIEW_PASSWORD: 'x'}).role).toBe('');
  });

  test('the ordinary reviewer role is "user"', () => {
    expect(REVIEWER_ROLE).toBe('user');
  });

  test('refuses to run without an explicit role', async () => {
    const env = {...base};
    delete env.STORE_REVIEW_ROLE;

    await expect(seedStoreReviewer({env, backendDir})).rejects.toThrow(
      /STORE_REVIEW_ROLE must be "user"/,
    );
    expect(connectToDatabase).not.toHaveBeenCalled();
  });

  test.each(['admin', 'matchmaker'])('refuses the %s role', async role => {
    await expect(
      seedStoreReviewer({env: {...base, STORE_REVIEW_ROLE: role}, backendDir}),
    ).rejects.toThrow(/Staff roles can read real candidate data/);
    expect(connectToDatabase).not.toHaveBeenCalled();
  });
});

test('seeding never takes over an existing account with the same phone or email', async () => {
  const {phone, email} = readReviewerInput(base);
  await User.create({phone, email, role: 'admin'});
  await expect(seedStoreReviewer({env: {...base}, backendDir})).rejects.toThrow(
    /collision/,
  );
  expect(await User.find({})).toMatchObject([{role: 'admin'}]);
});

test('reviewer password login can review only the isolated sample', async () => {
  await seedStoreReviewer({env: {...base}, backendDir});
  await seedStoreReviewer({env: {...base}, backendDir});
  const {phone, password} = readReviewerInput(base);
  const login = await request(auth)
    .post('/auth/login')
    .send({phone, password})
    .expect(200);
  const {user, token} = login.body;
  expect(user.role).toBe('user');
  const headers = {Authorization: `Bearer ${token}`};
  const sample = await Profile.create({
    ownerUserId: user.id,
    fullName: 'Sample',
    phone,
  });
  const unrelated = await Profile.create({
    ownerUserId: 'someone-else',
    phone,
    fullName: 'Private',
    assignedMatchmaker: user.id,
  });
  const list = await request(profiles)
    .get('/profiles?status=all')
    .set(headers)
    .expect(200);
  expect(list.body.profiles).toMatchObject([{fullName: 'Sample'}]);
  await request(profiles)
    .get(`/profiles/${sample.id}`)
    .set(headers)
    .expect(200);
  await request(profiles)
    .put(`/profiles/${sample.id}`)
    .set(headers)
    .send({fullName: 'Edited sample'})
    .expect(200);
  expect((await Profile.findById(sample.id)).fullName).toBe('Edited sample');
  await request(profiles)
    .get(`/profiles/${unrelated.id}`)
    .set(headers)
    .expect(403);
  await request(profiles)
    .put(`/profiles/${unrelated.id}`)
    .set(headers)
    .send({fullName: 'Forbidden'})
    .expect(403);
  await request(profiles)
    .post('/profiles')
    .set(headers)
    .send({phone, fullName: 'New', candidatePermissionConfirmed: true})
    .expect(403);
  await request(auth).post('/auth/logout').set(headers).expect(200);
  await request(profiles).get('/profiles').set(headers).expect(401);
});

const isolatedStaff = {
  ...base,
  STORE_REVIEW_ROLE: 'matchmaker',
  STORE_REVIEW_ISOLATED_QA: 'true',
};

test.each(['user', 'matchmaker', 'admin'])(
  'production refuses %s even with seed confirmation',
  async role => {
    const env = {
      ...isolatedStaff,
      STORE_REVIEW_ROLE: role,
      APP_ENV: 'prod',
      CONFIRM_PROD_SEED: 'thematchers-39ff5',
    };
    await expect(seedStoreReviewer({env, backendDir})).rejects.toThrow(
      /QA only/,
    );
    expect(connectToDatabase).not.toHaveBeenCalled();
  },
);

test('isolated QA allows staff review and verified candidate registration as separate principals', async () => {
  await seedStoreReviewer({env: {...isolatedStaff}, backendDir});
  const {phone: matchmakerPhone, password} = readReviewerInput(isolatedStaff);
  const staff = await request(auth)
    .post('/auth/login')
    .send({phone: matchmakerPhone, password})
    .expect(200);
  expect(staff.body.user.role).toBe('matchmaker');
  const staffAuth = {Authorization: `Bearer ${staff.body.token}`};
  await request(profiles)
    .post('/profiles')
    .set(staffAuth)
    .send({fullName: 'Staff sample', phone: '0500000007'})
    .expect(201);
  const phone = '0500000008';
  await request(auth)
    .post('/auth/candidate/send-code')
    .send({phone, matchmakerPhone})
    .expect(200);
  fakeAdminAuth.verifyIdToken.mockResolvedValueOnce({
    phone_number: '+972500000008',
  });
  const candidate = await request(auth)
    .post('/auth/candidate/verify-firebase')
    .send({phone, matchmakerPhone, firebaseIdToken: 'mock-firebase'})
    .expect(200);
  expect(candidate.body.user).toMatchObject({
    role: 'user',
    matchmakerId: staff.body.user.id,
  });
  const candidateAuth = {Authorization: `Bearer ${candidate.body.token}`};
  const created = await request(profiles)
    .post('/profiles')
    .set(candidateAuth)
    .send({
      phone,
      fullName: 'Candidate sample',
      candidatePermissionConfirmed: true,
    })
    .expect(201);
  expect(created.body.profile).toMatchObject({
    ownerUserId: candidate.body.user.id,
    assignedMatchmaker: staff.body.user.id,
  });
  const mine = await request(profiles)
    .get('/profiles')
    .set(candidateAuth)
    .expect(200);
  expect(mine.body.profiles).toMatchObject([{fullName: 'Candidate sample'}]);
  const assigned = await request(profiles)
    .get('/profiles?scope=mine')
    .set(staffAuth)
    .expect(200);
  expect(assigned.body.profiles).toHaveLength(2);
  for (const headers of [candidateAuth, staffAuth]) {
    await request(auth).post('/auth/logout').set(headers).expect(200);
    await request(profiles).get('/profiles').set(headers).expect(401);
  }
});
