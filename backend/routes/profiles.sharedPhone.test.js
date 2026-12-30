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
const profilesRouter = require('./profiles');

const app = createTestApp('/api/profiles', profilesRouter);

const PARENT_PHONE = '0500000100';

const child = (fullName, phone = PARENT_PHONE, extra = {}) => ({
  fullName,
  phone,
  gender: 'female',
  city: 'בני ברק',
  age: 20,
  status: 'active',
  relationshipStatus: '',
  // Each new account holder-created candidate carries its own confirmation.
  candidatePermissionConfirmed: true,
  ...extra,
});

const auth = token => ({Authorization: `Bearer ${token}`});

const storageUrl = path =>
  `https://firebasestorage.googleapis.com/v0/b/fake-bucket/o/${encodeURIComponent(
    path,
  )}?alt=media&token=test`;

let emailCounter = 0;
const accountHolder = async (overrides = {}) => {
  emailCounter += 1;
  const matchmaker = await createAuthedUser(User, {
    role: 'matchmaker',
    phone: `05077${String(emailCounter).padStart(5, '0')}`,
    email: `matchmaker-shared${emailCounter}@example.test`,
  });
  return createCandidateSession(User, {
    matchmaker,
    phone: overrides.phone || `05009${String(emailCounter).padStart(5, '0')}`,
  });
};

const createChild = (token, body) =>
  request(app).post('/api/profiles').set(auth(token)).send(body);

beforeEach(() => {
  resetFakeFirestore();
  jest.clearAllMocks();
});

describe('several candidate profiles under one phone number', () => {
  test('an account holder registers two children with the same phone number', async () => {
    const {token, user} = await accountHolder();

    const first = await createChild(token, child('ילדה ראשונה'));
    const second = await createChild(token, child('ילדה שנייה'));

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(first.body.profile._id).not.toBe(second.body.profile._id);
    expect(first.body.profile.ownerUserId).toBe(user.id);
    expect(second.body.profile.ownerUserId).toBe(user.id);

    const sharing = await Profile.find({phone: PARENT_PHONE});
    expect(sharing).toHaveLength(2);
  });

  test('a matchmaker can also create several candidates with one phone number', async () => {
    const {token} = await createAuthedUser(User, {
      role: 'matchmaker',
      phone: '0500000200',
      email: 'matchmaker-shared@example.test',
    });

    const first = await createChild(token, child('מועמדת א', '0500000300'));
    const second = await createChild(token, child('מועמדת ב', '0500000300'));

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(first.body.profile.ownerUserId).toBe('');
  });

  test('user accounts keep their unique phone number', async () => {
    await createAuthedUser(User, {
      role: 'user',
      phone: '0500000400',
      email: 'first-account@example.test',
    });

    const duplicate = new User({
      fullName: 'חשבון כפול',
      phone: '0500000400',
      email: 'second-account@example.test',
      role: 'user',
      isActive: true,
    });

    await expect(duplicate.save()).rejects.toThrow(/phone is already in use/);
  });
});

describe('account holder access to candidate profiles', () => {
  test('an account holder lists only the profiles they own', async () => {
    const holderA = await accountHolder();
    const holderB = await accountHolder();
    const matchmaker = await createAuthedUser(User, {
      role: 'matchmaker',
      phone: '0500000500',
      email: 'matchmaker-list@example.test',
    });

    const ownA = await createChild(holderA.token, child('של א'));
    await createChild(holderB.token, child('של ב', '0500000600'));
    await createChild(matchmaker.token, child('של שדכנית', '0500000700'));

    const list = await request(app).get('/api/profiles').set(auth(holderA.token));

    expect(list.status).toBe(200);
    expect(list.body.profiles.map(profile => profile._id)).toEqual([
      ownA.body.profile._id,
    ]);
  });

  test('an account holder can view, edit and archive their own child', async () => {
    const {token} = await accountHolder();
    const created = await createChild(token, child('לעריכה'));
    const id = created.body.profile._id;

    const detail = await request(app).get(`/api/profiles/${id}`).set(auth(token));
    expect(detail.status).toBe(200);

    const updated = await request(app)
      .put(`/api/profiles/${id}`)
      .set(auth(token))
      .send({city: 'ירושלים'});
    expect(updated.status).toBe(200);
    expect(updated.body.profile.city).toBe('ירושלים');

    const archived = await request(app)
      .post(`/api/profiles/${id}/archive`)
      .set(auth(token))
      .send({reason: 'married'});
    expect(archived.status).toBe(200);
  });

  test('an account holder cannot view, edit or archive another account holder\'s child', async () => {
    const owner = await accountHolder();
    const intruder = await accountHolder();
    const created = await createChild(owner.token, child('של הבעלים'));
    const id = created.body.profile._id;

    const detail = await request(app).get(`/api/profiles/${id}`).set(auth(intruder.token));
    expect(detail.status).toBe(403);

    const edit = await request(app)
      .put(`/api/profiles/${id}`)
      .set(auth(intruder.token))
      .send({city: 'לא מורשה'});
    expect(edit.status).toBe(403);

    const archive = await request(app)
      .post(`/api/profiles/${id}/archive`)
      .set(auth(intruder.token))
      .send({reason: 'married'});
    expect(archive.status).toBe(403);

    const stored = await Profile.findById(id);
    expect(stored.city).toBe('בני ברק');
    expect(stored.status).toBe('active');
  });

  test('an account holder cannot read a profile managed by a matchmaker', async () => {
    const holder = await accountHolder();
    const matchmaker = await createAuthedUser(User, {
      role: 'matchmaker',
      phone: '0500000800',
      email: 'matchmaker-legacy@example.test',
    });
    const created = await createChild(matchmaker.token, child('של שדכנית', '0500000900'));

    const response = await request(app)
      .get(`/api/profiles/${created.body.profile._id}`)
      .set(auth(holder.token));

    expect(response.status).toBe(403);
  });

  test('an account holder cannot delete a profile, which remains admin-only', async () => {
    const {token} = await accountHolder();
    const created = await createChild(token, child('למחיקה'));

    const response = await request(app)
      .delete(`/api/profiles/${created.body.profile._id}`)
      .set(auth(token));

    expect(response.status).toBe(403);
  });

  test('ownerUserId sent by the client is ignored on create and update', async () => {
    const holderA = await accountHolder();
    const holderB = await accountHolder();

    const created = await createChild(
      holderA.token,
      child('ניסיון זיוף', '0500001000', {ownerUserId: holderB.user.id}),
    );
    expect(created.status).toBe(201);
    expect(created.body.profile.ownerUserId).toBe(holderA.user.id);

    const updated = await request(app)
      .put(`/api/profiles/${created.body.profile._id}`)
      .set(auth(holderA.token))
      .send({ownerUserId: holderB.user.id});
    expect(updated.status).toBe(200);
    expect(updated.body.profile.ownerUserId).toBe(holderA.user.id);
  });

  test('an account holder cannot set the assigned matchmaker or link a partner they do not own', async () => {
    const holderA = await accountHolder();
    const holderB = await accountHolder();
    const ownChild = await createChild(holderA.token, child('ילד א', '0500001100'));
    const otherChild = await createChild(holderB.token, child('ילד ב', '0500001200'));

    const response = await request(app)
      .put(`/api/profiles/${ownChild.body.profile._id}`)
      .set(auth(holderA.token))
      .send({
        assignedMatchmaker: 'someone-else',
        partnerProfileId: otherChild.body.profile._id,
      });

    expect(response.status).toBe(403);
    const stored = await Profile.findById(ownChild.body.profile._id);
    // The matchmaker comes from the session, never from the body.
    expect(stored.assignedMatchmaker).toBe(holderA.matchmaker.user.id);
    expect(stored.partnerProfileId).toBeFalsy();
  });

  test('an account holder can link two children they both own as partners', async () => {
    const {token} = await accountHolder();
    const first = await createChild(token, child('אחות א', '0500001300'));
    const second = await createChild(token, child('אחות ב', '0500001400'));

    const response = await request(app)
      .put(`/api/profiles/${first.body.profile._id}`)
      .set(auth(token))
      .send({partnerProfileId: second.body.profile._id});

    expect(response.status).toBe(200);
  });

  test('matchmaker-managed profiles are still served to their matchmaker', async () => {
    const matchmaker = await createAuthedUser(User, {
      role: 'matchmaker',
      phone: '0500001500',
      email: 'matchmaker-owner@example.test',
    });
    const created = await createChild(matchmaker.token, child('מועמדת שדכנית', '0500001600'));

    const response = await request(app)
      .get(`/api/profiles/${created.body.profile._id}`)
      .set(auth(matchmaker.token));

    expect(response.status).toBe(200);
  });
});

describe('orphaned images after a failed profile creation', () => {
  test('images uploaded for a failed create are removed from storage', async () => {
    const {token, user} = await accountHolder();
    const path = `profile-images/${user.id}/orphan.jpg`;

    const response = await createChild(token, {
      phone: PARENT_PHONE,
      images: [storageUrl(path)],
    });

    expect(response.status).toBe(400);
    expect(fakeStorageDelete).toHaveBeenCalledWith({ignoreNotFound: true});
    expect(fakeStorageDelete).toHaveBeenCalledTimes(1);
  });

  test('images still referenced by a saved profile are kept', async () => {
    const {token, user} = await accountHolder();
    const path = `profile-images/${user.id}/shared.jpg`;

    const saved = await createChild(token, child('עם תמונה', PARENT_PHONE, {images: [storageUrl(path)]}));
    expect(saved.status).toBe(201);

    const failed = await createChild(token, {phone: PARENT_PHONE, images: [storageUrl(path)]});
    expect(failed.status).toBe(400);
    expect(fakeStorageDelete).not.toHaveBeenCalled();
  });

  test('images stored in another account folder are never deleted', async () => {
    const {token} = await accountHolder();

    const response = await createChild(token, {
      phone: PARENT_PHONE,
      images: [storageUrl('profile-images/someone-else/photo.jpg')],
    });

    expect(response.status).toBe(400);
    expect(fakeStorageDelete).not.toHaveBeenCalled();
  });
});

describe('candidate phone numbers stay separate from the account', () => {
  test('candidates of one account may have different phone numbers', async () => {
    const {token, user} = await accountHolder({phone: '0500000900'});

    const first = await createChild(token, child('מועמד ראשון', '0500000901'));
    const second = await createChild(token, child('מועמד שני', '0500000902'));

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(first.body.profile.ownerUserId).toBe(user.id);
    expect(second.body.profile.ownerUserId).toBe(user.id);
    expect(first.body.profile.phone).toBe('0500000901');
    expect(second.body.profile.phone).toBe('0500000902');
  });

  test('editing a candidate phone does not change the account phone or login', async () => {
    const {token, user} = await accountHolder({phone: '0500000910'});
    const created = await createChild(token, child('מועמד לעדכון', '0500000910'));
    const id = created.body.profile._id;

    const updated = await request(app)
      .put(`/api/profiles/${id}`)
      .set(auth(token))
      .send({phone: '0500000911'});

    expect(updated.status).toBe(200);
    expect(updated.body.profile.phone).toBe('0500000911');

    // A candidate phone never creates or changes a login account.
    expect(await User.find({phone: '0500000910'})).toHaveLength(0);
    const stillSignedIn = await request(app).get('/api/profiles').set(auth(token));
    expect(stillSignedIn.status).toBe(200);
    expect(user.id).toBe('candidate-0500000910');

    const profile = await Profile.findById(id);
    expect(profile.phone).toBe('0500000911');
  });

  test('editing one candidate does not change the other candidates of the account', async () => {
    const {token} = await accountHolder();
    const first = await createChild(token, child('ראשונה', PARENT_PHONE, {city: 'ירושלים'}));
    const second = await createChild(token, child('שנייה', PARENT_PHONE, {city: 'חיפה'}));

    await request(app)
      .put(`/api/profiles/${first.body.profile._id}`)
      .set(auth(token))
      .send({fullName: 'ראשונה מעודכנת', city: 'תל אביב', phone: '0500000950'});

    const untouched = await Profile.findById(second.body.profile._id);
    expect(untouched.fullName).toBe('שנייה');
    expect(untouched.city).toBe('חיפה');
    expect(untouched.phone).toBe(PARENT_PHONE);
  });

  test('a candidate phone that matches another account never gives access to it', async () => {
    const owner = await accountHolder({phone: '0500000960'});
    const other = await accountHolder({phone: '0500000961'});

    const otherChild = await createChild(owner.token, child('של הבעלים', '0500000970'));

    const read = await request(app)
      .get(`/api/profiles/${otherChild.body.profile._id}`)
      .set(auth(other.token));
    const write = await request(app)
      .put(`/api/profiles/${otherChild.body.profile._id}`)
      .set(auth(other.token))
      .send({fullName: 'נכתב על ידי זר'});

    expect(read.status).toBe(403);
    expect(write.status).toBe(403);

    const stored = await Profile.findById(otherChild.body.profile._id);
    expect(stored.fullName).toBe('של הבעלים');
  });
});
