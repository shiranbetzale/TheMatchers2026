const {resetFakeFirestore, fakeStorageDelete} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser, createCandidateSession} = require('../testUtils/testApp');

jest.mock('../services/pushNotifications', () => ({
  notifyProfileCreated: jest.fn(async () => ({successCount: 1, failureCount: 0})),
  notifyProfileRelationshipStatus: jest.fn(async () => ({
    successCount: 1,
    failureCount: 0,
  })),
}));

const request = require('supertest');
const User = require('../models/User');
const Profile = require('../models/Profile');
const {uploadFolder} = require('../services/profileImages');
const profilesRouter = require('./profiles');

const app = createTestApp('/api/profiles', profilesRouter);

const storageUrl = path =>
  `https://firebasestorage.googleapis.com/v0/b/fake-bucket/o/${encodeURIComponent(
    path,
  )}?alt=media&token=test`;

const auth = token => ({Authorization: `Bearer ${token}`});

let counter = 0;
// A candidate account holder: signed in through its own matchmaker, the way
// the candidate login issues the session.
const accountHolder = async (phone, label) => {
  const matchmaker = await createAuthedUser(User, {
    role: 'matchmaker',
    phone: `05066${String(counter).padStart(5, '0')}`,
    email: `matchmaker-${label}-${counter}@example.test`,
  });
  return createCandidateSession(User, {matchmaker, phone});
};

const account = (role, overrides = {}) => {
  counter += 1;
  if (role === 'user') {
    return accountHolder(`05012${String(counter).padStart(5, '0')}`, 'own');
  }
  return createAuthedUser(User, {
    role,
    phone: `05012${String(counter).padStart(5, '0')}`,
    email: `${role}-${counter}@example.test`,
    ...overrides,
  });
};

const child = (fullName, extra = {}) => ({
  fullName,
  phone: '0501999999',
  gender: 'female',
  city: 'בני ברק',
  age: 20,
  status: 'active',
  relationshipStatus: '',
  // Each new account holder-created candidate carries its own confirmation.
  candidatePermissionConfirmed: true,
  ...extra,
});

const createProfile = (token, body) =>
  request(app).post('/api/profiles').set(auth(token)).send(body);

beforeEach(() => {
  resetFakeFirestore();
  jest.clearAllMocks();
});

describe('image references on profile creation', () => {
  test('an account holder may attach photos from its own uploads', async () => {
    const holder = await account('user');
    const own = storageUrl(`profile-images/${holder.user.id}/mine.jpg`);

    const response = await createProfile(holder.token, child('עם תמונה', {images: [own]}));

    expect(response.status).toBe(201);
    // The response carries short-lived read links; storage keeps the reference.
    expect(response.body.profile.images).toEqual([expect.stringContaining('https://signed.example/')]);
    expect((await Profile.findById(response.body.profile._id)).images).toEqual([
      `profile-image:profile-images/${holder.user.id}/mine.jpg`,
    ]);
  });

  test('an account holder cannot attach a photo stored in another account folder', async () => {
    const holder = await account('user');
    const foreign = storageUrl('profile-images/someone-else/photo.jpg');

    const response = await createProfile(holder.token, child('תמונה זרה', {images: [foreign]}));

    expect(response.status).toBe(403);
    expect(response.body.error).toBe('image_not_owned');
    expect(await Profile.find({fullName: 'תמונה זרה'})).toHaveLength(0);
  });

  test('an account holder cannot attach an external image URL', async () => {
    const holder = await account('user');

    const response = await createProfile(
      holder.token,
      child('קישור חיצוני', {images: ['https://example.com/photo.jpg']}),
    );

    expect(response.status).toBe(403);
    expect(response.body.error).toBe('image_not_owned');
  });

  test('an account holder cannot send images as something other than a list', async () => {
    const holder = await account('user');

    const response = await createProfile(
      holder.token,
      child('לא רשימה', {images: 'profile-images/x.jpg'}),
    );

    expect(response.status).toBe(403);
    expect(response.body.error).toBe('image_not_owned');
  });

  test('a failed create removes only the orphaned photos from the account holder folder', async () => {
    const holder = await account('user');
    const own = storageUrl(`profile-images/${holder.user.id}/orphan.jpg`);
    const foreign = storageUrl('profile-images/someone-else/keep.jpg');

    const response = await createProfile(
      holder.token,
      child('נכשל', {images: [own, foreign]}),
    );

    expect(response.status).toBe(403);
    expect(fakeStorageDelete).toHaveBeenCalledTimes(1);
  });

  test('matchmakers may attach photos they uploaded, but not another folder', async () => {
    const matchmaker = await account('matchmaker');
    const own = storageUrl(`${uploadFolder(matchmaker.user.id)}mine.jpg`);
    const foreign = storageUrl('profile-images/someone-else/photo.jpg');

    const allowed = await createProfile(matchmaker.token, child('מועמדת', {images: [own]}));
    expect(allowed.status).toBe(201);

    const refused = await createProfile(matchmaker.token, child('זרה', {images: [foreign]}));
    expect(refused.status).toBe(403);
    expect(refused.body.error).toBe('image_not_owned');
  });
});

describe('image references on profile update', () => {
  test('an account holder may keep existing photos and add its own upload', async () => {
    const holder = await account('user');
    const existing = storageUrl(`profile-images/${holder.user.id}/first.jpg`);
    const created = await createProfile(holder.token, child('עדכון', {images: [existing]}));
    const id = created.body.profile._id;
    const added = storageUrl(`profile-images/${holder.user.id}/second.jpg`);

    const response = await request(app)
      .put(`/api/profiles/${id}`)
      .set(auth(holder.token))
      .send({images: [existing, added]});

    expect(response.status).toBe(200);
    expect((await Profile.findById(id)).images).toEqual([
      `profile-image:profile-images/${holder.user.id}/first.jpg`,
      `profile-image:profile-images/${holder.user.id}/second.jpg`,
    ]);
  });

  test('an account holder cannot add a photo from another account to its profile', async () => {
    const holder = await account('user');
    const created = await createProfile(holder.token, child('לעדכון'));
    const id = created.body.profile._id;
    const foreign = storageUrl('profile-images/someone-else/photo.jpg');

    const response = await request(app)
      .put(`/api/profiles/${id}`)
      .set(auth(holder.token))
      .send({images: [foreign]});

    expect(response.status).toBe(403);
    expect(response.body.error).toBe('image_not_owned');
    const stored = await Profile.findById(id);
    expect(stored.images || []).toEqual([]);
  });

  test('an account holder may reuse a photo from its own sibling profile', async () => {
    const holder = await account('user');
    const photo = storageUrl(`profile-images/${holder.user.id}/first.jpg`);
    const first = await createProfile(holder.token, child('ראשונה', {images: [photo]}));
    const second = await createProfile(holder.token, child('שנייה'));

    const response = await request(app)
      .put(`/api/profiles/${second.body.profile._id}`)
      .set(auth(holder.token))
      .send({images: [photo]});

    // The photo is in the account holder's own folder, so it is allowed; the
    // first child keeps it too. Only foreign folders are rejected.
    expect(response.status).toBe(200);
    expect((await Profile.findById(first.body.profile._id)).images).toEqual([
      `profile-image:profile-images/${holder.user.id}/first.jpg`,
    ]);
  });

  test('matchmakers may set only their own uploads on profiles they manage', async () => {
    const matchmaker = await account('matchmaker');
    const created = await createProfile(matchmaker.token, child('שדכנית'));
    const id = created.body.profile._id;

    const foreign = await request(app)
      .put(`/api/profiles/${id}`)
      .set(auth(matchmaker.token))
      .send({images: [storageUrl('profile-images/someone-else/photo.jpg')]});

    expect(foreign.status).toBe(403);
    expect(foreign.body.error).toBe('image_not_owned');

    const own = await request(app)
      .put(`/api/profiles/${id}`)
      .set(auth(matchmaker.token))
      .send({images: [storageUrl(`${uploadFolder(matchmaker.user.id)}mine.jpg`)]});

    expect(own.status).toBe(200);
  });
});

describe('admin assignment of owners for legacy profiles', () => {
  test('an admin can assign an account holder as the owner', async () => {
    const admin = await account('admin');
    // Owner assignment is validated against stored login accounts.
    const holder = await createAuthedUser(User, {
      role: 'user',
      phone: '0501777777',
      email: 'legacy-owner@example.test',
    });
    const legacy = await Profile.create({fullName: 'ישנה', phone: '0501888888'});

    const response = await request(app)
      .put(`/api/profiles/${legacy.id}/owner`)
      .set(auth(admin.token))
      .send({ownerUserId: String(holder.user.id)});

    expect(response.status).toBe(200);
    expect(response.body.profile.ownerUserId).toBe(String(holder.user.id));
  });

  test('ownership is not assigned from a matching phone number', async () => {
    const holder = await account('user', {phone: '0501777777'});
    await Profile.create({fullName: 'מספר זהה', phone: '0501777777'});

    const list = await request(app).get('/api/profiles').set(auth(holder.token));

    expect(list.body.profiles).toHaveLength(0);
  });

  test('an account holder cannot assign ownership', async () => {
    const holder = await account('user');
    const other = await account('user');
    const legacy = await Profile.create({fullName: 'ישנה', phone: '0501666666'});

    const response = await request(app)
      .put(`/api/profiles/${legacy.id}/owner`)
      .set(auth(holder.token))
      .send({ownerUserId: String(other.user.id)});

    expect(response.status).toBe(403);
    expect((await Profile.findById(legacy.id)).ownerUserId).toBeFalsy();
  });

  test('a matchmaker or inactive account cannot be made owner', async () => {
    const admin = await account('admin');
    const matchmaker = await account('matchmaker');
    const inactive = await account('user', {isActive: false});
    const legacy = await Profile.create({fullName: 'ישנה', phone: '0501555555'});

    const asMatchmaker = await request(app)
      .put(`/api/profiles/${legacy.id}/owner`)
      .set(auth(admin.token))
      .send({ownerUserId: String(matchmaker.user.id)});
    const asInactive = await request(app)
      .put(`/api/profiles/${legacy.id}/owner`)
      .set(auth(admin.token))
      .send({ownerUserId: String(inactive.user.id)});

    expect(asMatchmaker.status).toBe(400);
    expect(asInactive.status).toBe(400);
  });

  test('an admin can clear an owner', async () => {
    const admin = await account('admin');
    const holder = await account('user');
    const created = await createProfile(holder.token, child('לניקוי'));

    const response = await request(app)
      .put(`/api/profiles/${created.body.profile._id}/owner`)
      .set(auth(admin.token))
      .send({ownerUserId: ''});

    expect(response.status).toBe(200);
    expect(response.body.profile.ownerUserId).toBe('');
  });
});

describe('partner links stay within one owner', () => {
  test('an account holder cannot link or archive a same-named child of another account holder', async () => {
    const holderA = await account('user');
    const holderB = await account('user');
    const otherChild = await createProfile(holderB.token, child('דנה'));
    const mine = await createProfile(holderA.token, child('יעל'));

    const response = await request(app)
      .put(`/api/profiles/${mine.body.profile._id}`)
      .set(auth(holderA.token))
      .send({relationshipStatus: 'married', partnerName: 'דנה'});

    // No partner the account may manage exists, so the change is refused
    // instead of archiving only one of the two profiles.
    expect(response.status).toBe(409);
    expect(response.body.error).toBe('partner_sync_required');
    expect((await Profile.findById(mine.body.profile._id)).status).toBe('active');
    const stored = await Profile.findById(otherChild.body.profile._id);
    expect(stored.status).toBe('active');
    expect(stored.archivedReason).toBeFalsy();
  });

  test('a partner is never found by name: a same-named profile is not linked', async () => {
    const holder = await account('user');
    const sameName = await createProfile(holder.token, child('נועם'));
    const mine = await createProfile(holder.token, child('רון'));

    const response = await request(app)
      .put(`/api/profiles/${mine.body.profile._id}`)
      .set(auth(holder.token))
      .send({relationshipStatus: 'engaged', partnerName: 'נועם'});

    expect(response.status).toBe(409);
    expect(response.body.error).toBe('partner_sync_required');
    expect((await Profile.findById(sameName.body.profile._id)).status).toBe('active');
  });

  test('an account holder links an owned partner by profile id, and it is archived', async () => {
    const holder = await account('user');
    const ownPartner = await createProfile(holder.token, child('נועם'));
    const mine = await createProfile(holder.token, child('רון'));

    const response = await request(app)
      .put(`/api/profiles/${mine.body.profile._id}`)
      .set(auth(holder.token))
      .send({
        relationshipStatus: 'engaged',
        partnerName: 'נועם',
        partnerProfileId: ownPartner.body.profile._id,
      });

    expect(response.status).toBe(200);
    const stored = await Profile.findById(ownPartner.body.profile._id);
    expect(stored.status).toBe('archived');
    expect(stored.archivedReason).toBe('engaged');
    expect(stored.partnerProfileId).toBe(mine.body.profile._id);
  });
});
