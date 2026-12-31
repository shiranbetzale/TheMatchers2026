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

  test('an account holder can view and edit their own child, but not archive it', async () => {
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
    expect(archived.status).toBe(403);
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

describe('the same candidate cannot be added twice', () => {
  const matchmakerSession = async (n) => {
    const {token} = await createAuthedUser(User, {
      role: 'matchmaker',
      phone: `05066000${n}0`,
      email: `matchmaker-dup${n}@example.test`,
    });
    return token;
  };

  test('a second matchmaker cannot add a candidate who is already in the system', async () => {
    const first = await matchmakerSession(1);
    const second = await matchmakerSession(2);

    const created = await createChild(first, child('רחל לוי', '0500000400'));
    const duplicate = await createChild(second, child('רחל לוי', '0500000400'));

    expect(created.status).toBe(201);
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error).toBe('candidate_already_exists');
    expect(await Profile.find({fullName: 'רחל לוי'})).toHaveLength(1);
  });

  test('the same candidate under another phone format is still a duplicate', async () => {
    const first = await matchmakerSession(3);
    const second = await matchmakerSession(4);

    await createChild(first, child('רחל לוי', '0500000401'));
    const duplicate = await createChild(second, child('רחל לוי', '050-000-0401'));

    expect(duplicate.status).toBe(409);
  });

  test('extra spaces and letter case do not make a different candidate', async () => {
    const first = await matchmakerSession(5);
    const second = await matchmakerSession(6);

    await createChild(first, child('Rachel Levi', '0500000402'));
    const duplicate = await createChild(second, child('  rachel   levi ', '0500000402'));

    expect(duplicate.status).toBe(409);
  });

  test('the same name with another phone number is a different candidate', async () => {
    const first = await matchmakerSession(7);
    const second = await matchmakerSession(8);

    await createChild(first, child('רחל לוי', '0500000403'));
    const other = await createChild(second, child('רחל לוי', '0500000404'));

    expect(other.status).toBe(201);
  });

  test('two children of one parent with different names are both allowed', async () => {
    const {token} = await accountHolder();

    const first = await createChild(token, child('ילדה ראשונה', '0500000405'));
    const second = await createChild(token, child('ילדה שנייה', '0500000405'));

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
  });
});

describe('GET /api/profiles/duplicate-check', () => {
  const check = (token, query) =>
    request(app).get('/api/profiles/duplicate-check').set(auth(token)).query(query);

  test('reports an existing candidate with the same name and phone, in any phone format', async () => {
    const {token} = await createAuthedUser(User, {
      role: 'matchmaker',
      phone: '0506600900',
      email: 'matchmaker-check@example.test',
    });
    await createChild(token, child('רחל לוי', '0500000500'));

    const response = await check(token, {fullName: '  רחל   לוי ', phone: '050-000-0500'});

    expect(response.status).toBe(200);
    expect(response.body).toEqual({exists: true});
  });

  test('reports no candidate for a new name or a new phone', async () => {
    const {token} = await createAuthedUser(User, {
      role: 'matchmaker',
      phone: '0506600901',
      email: 'matchmaker-check2@example.test',
    });
    await createChild(token, child('רחל לוי', '0500000501'));

    const otherName = await check(token, {fullName: 'שרה כהן', phone: '0500000501'});
    const otherPhone = await check(token, {fullName: 'רחל לוי', phone: '0500000502'});

    expect(otherName.body).toEqual({exists: false});
    expect(otherPhone.body).toEqual({exists: false});
  });

  test('requires both name and phone', async () => {
    const {token} = await createAuthedUser(User, {
      role: 'matchmaker',
      phone: '0506600902',
      email: 'matchmaker-check3@example.test',
    });

    const response = await check(token, {fullName: 'רחל לוי'});

    expect(response.status).toBe(400);
  });

  test('does not return the matching record, only the answer', async () => {
    const {token} = await createAuthedUser(User, {
      role: 'matchmaker',
      phone: '0506600903',
      email: 'matchmaker-check4@example.test',
    });
    await createChild(token, child('רחל לוי', '0500000503'));

    const response = await check(token, {fullName: 'רחל לוי', phone: '0500000503'});

    expect(Object.keys(response.body)).toEqual(['exists']);
  });
});

describe('duplicate check: who may ask, limits, archived profiles and save parity', () => {
  const check = (token, query) =>
    request(app).get('/api/profiles/duplicate-check').set(auth(token)).query(query);

  const staffToken = async (n, role = 'matchmaker') => {
    const {token} = await createAuthedUser(User, {
      role,
      phone: `05077000${n}0`,
      email: `staff-check${n}@example.test`,
    });
    return token;
  };

  test('a matchmaker and an admin may ask', async () => {
    const matchmaker = await staffToken(1);
    const admin = await staffToken(2, 'admin');

    expect((await check(matchmaker, {fullName: 'רחל לוי', phone: '0500000600'})).status).toBe(200);
    expect((await check(admin, {fullName: 'רחל לוי', phone: '0500000600'})).status).toBe(200);
  });

  test('a parent account cannot ask, even for its own child', async () => {
    const {token} = await accountHolder();

    const response = await check(token, {fullName: 'ילדה', phone: PARENT_PHONE});

    expect(response.status).toBe(403);
    expect(response.body).not.toHaveProperty('exists');
  });

  test('a request without a valid session is refused', async () => {
    const response = await request(app)
      .get('/api/profiles/duplicate-check')
      .query({fullName: 'רחל לוי', phone: '0500000600'});

    expect(response.status).toBe(401);
  });

  test('a matchmaker is limited to 60 checks in 15 minutes, then gets 429', async () => {
    const token = await staffToken(3);
    const query = {fullName: 'שם לבדיקה', phone: '0500000601'};

    for (let i = 0; i < 60; i += 1) {
      const allowed = await check(token, query);
      expect(allowed.status).toBe(200);
    }
    const blocked = await check(token, query);

    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toBe('rate_limited');
    expect(blocked.headers['retry-after']).toBeDefined();
  });

  test('the limit belongs to each matchmaker, not shared between them', async () => {
    const first = await staffToken(4);
    const second = await staffToken(5);
    const query = {fullName: 'שם לבדיקה', phone: '0500000602'};

    for (let i = 0; i < 60; i += 1) {
      await check(first, query);
    }

    expect((await check(first, query)).status).toBe(429);
    expect((await check(second, query)).status).toBe(200);
  });

  test('an archived candidate counts as existing, in the check and on save', async () => {
    const matchmaker = await staffToken(6);
    await Profile.create({
      ...child('ארכיון לבדיקה', '0500000603'),
      status: 'archived',
      assignedMatchmaker: 'someone',
    });

    const answer = await check(matchmaker, {fullName: 'ארכיון לבדיקה', phone: '0500000603'});
    const save = await createChild(matchmaker, child('ארכיון לבדיקה', '0500000603'));

    expect(answer.body).toEqual({exists: true});
    expect(save.status).toBe(409);
    expect(save.body.error).toBe('candidate_already_exists');
  });

  test('the check and the save give the same answer for the same name and phone', async () => {
    const matchmaker = await staffToken(7);
    const cases = [
      {fullName: 'רחל לוי', phone: '0500000604'},
      {fullName: '  רחל   לוי ', phone: '050-000-0604'},
      {fullName: 'רחל לוי', phone: '0500000605'},
      {fullName: 'שרה כהן', phone: '0500000604'},
    ];
    await createChild(matchmaker, child('רחל לוי', '0500000604'));

    for (const candidate of cases) {
      const answer = await check(matchmaker, candidate);
      const save = await createChild(matchmaker, child(candidate.fullName, candidate.phone));

      expect(answer.body.exists).toBe(save.status === 409);
    }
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

describe('photos on an edit', () => {
  const edit = (token, id, body) =>
    request(app).put(`/api/profiles/${id}`).set(auth(token)).send(body);
  const setup = async () => {
    const {token, user} = await accountHolder();
    const urls = ['one.jpg', 'two.jpg'].map(name =>
      storageUrl(`profile-images/${user.id}/${name}`),
    );
    const response = await createChild(
      token,
      child('עם תמונות', PARENT_PHONE, {images: urls}),
    );
    const id = response.body.profile._id;

    return {token, urls, id, stored: (await Profile.findById(id)).images};
  };

  test('an edit that does not mention photos keeps them', async () => {
    const {token, id, stored} = await setup();

    const response = await edit(token, id, {city: 'אשדוד'});

    expect(response.status).toBe(200);
    expect((await Profile.findById(id)).images).toEqual(stored);
    expect(fakeStorageDelete).not.toHaveBeenCalled();
  });

  test('a removed photo is deleted from storage, the other one stays', async () => {
    const {token, urls, id, stored} = await setup();

    const response = await edit(token, id, {images: [urls[1]]});

    expect(response.status).toBe(200);
    expect((await Profile.findById(id)).images).toEqual([stored[1]]);
    expect(fakeStorageDelete).toHaveBeenCalledTimes(1);
  });

  test('a refused edit removes nothing', async () => {
    const {token, id, stored} = await setup();

    const response = await edit(token, id, {images: [], fullName: ''});

    expect(response.status).toBe(400);
    expect((await Profile.findById(id)).images).toEqual(stored);
    expect(fakeStorageDelete).not.toHaveBeenCalled();
  });
});
