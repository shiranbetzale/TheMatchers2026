const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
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
    return accountHolder(`05033${String(counter).padStart(5, '0')}`, 'own');
  }
  return createAuthedUser(User, {
    role,
    phone: `05033${String(counter).padStart(5, '0')}`,
    email: `${role}-own-${counter}@example.test`,
    ...overrides,
  });
};

const child = (fullName, extra = {}) => ({
  fullName,
  phone: '0503999999',
  gender: 'female',
  city: 'בני ברק',
  age: 20,
  status: 'active',
  relationshipStatus: '',
  candidatePermissionConfirmed: true,
  ...extra,
});

const createAs = (token, body) =>
  request(app).post('/api/profiles').set(auth(token)).send(body);

const editAs = (token, id, body) =>
  request(app).put(`/api/profiles/${id}`).set(auth(token)).send(body);

// A profile stored directly, for setups that need a specific owner or matchmaker.
const storeProfile = (fields) =>
  Profile.create({
    fullName: 'שם',
    phone: '0503888888',
    gender: 'male',
    status: 'active',
    relationshipStatus: '',
    ownerUserId: '',
    assignedMatchmaker: '',
    ...fields,
  });

beforeEach(() => {
  resetFakeFirestore();
  jest.clearAllMocks();
});

describe('an account holder cannot overwrite another account holder\'s profile', () => {
  test('editing another account holder\'s child by id is forbidden and leaves it unchanged', async () => {
    const holderA = await account('user');
    const holderB = await account('user');
    const victim = await createAs(holderB.token, child('ילדה של ב'));

    const response = await editAs(holderA.token, victim.body.profile._id, {
      fullName: 'נדרסה',
      phone: '0503000001',
    });

    expect(response.status).toBe(403);
    const stored = await Profile.findById(victim.body.profile._id);
    expect(stored.fullName).toBe('ילדה של ב');
    expect(stored.ownerUserId).toBe(holderB.user.id);
  });

  test('a client-sent _id cannot redirect an edit to another profile', async () => {
    const holderA = await account('user');
    const holderB = await account('user');
    const victim = await createAs(holderB.token, child('יעל ב'));
    const own = await createAs(holderA.token, child('יעל א'));
    const victimId = victim.body.profile._id;

    const response = await editAs(holderA.token, own.body.profile._id, {
      _id: victimId,
      id: victimId,
      fullName: 'שונה',
    });

    expect(response.status).toBe(200);
    expect(response.body.profile._id).toBe(own.body.profile._id);
    expect((await Profile.findById(victimId)).fullName).toBe('יעל ב');
    expect((await Profile.findById(own.body.profile._id)).fullName).toBe('שונה');
  });

  test('ownership fields sent on edit are ignored', async () => {
    const holderA = await account('user');
    const holderB = await account('user');
    const own = await createAs(holderA.token, child('רות'));

    const response = await editAs(holderA.token, own.body.profile._id, {
      ownerUserId: holderB.user.id,
      createdAt: '2001-01-01T00:00:00.000Z',
      relationshipNotifiedStatus: 'married',
    });

    expect(response.status).toBe(200);
    const stored = await Profile.findById(own.body.profile._id);
    expect(stored.ownerUserId).toBe(holderA.user.id);
    expect(stored.relationshipNotifiedStatus).toBeFalsy();
  });
});

describe('profile creation uses server-generated ids', () => {
  test('a client-chosen _id never overwrites an existing profile', async () => {
    const holderA = await account('user');
    const holderB = await account('user');
    const victim = await createAs(holderB.token, child('מטרה'));
    const victimId = victim.body.profile._id;

    const response = await createAs(holderA.token, child('חדשה', {_id: victimId, id: victimId}));

    expect(response.status).toBe(201);
    expect(response.body.profile._id).not.toBe(victimId);
    expect((await Profile.findById(victimId)).fullName).toBe('מטרה');
  });

  test('a client-sent ownerUserId is ignored on create', async () => {
    const holderA = await account('user');
    const holderB = await account('user');

    const response = await createAs(holderA.token, child('ללא בעלים', {ownerUserId: holderB.user.id}));

    expect(response.status).toBe(201);
    expect(response.body.profile.ownerUserId).toBe(holderA.user.id);
  });

  test('a matchmaker cannot set ownership or the document id', async () => {
    const matchmaker = await account('matchmaker');
    const holder = await account('user');
    const victim = await createAs(holder.token, child('ילדה'));

    const response = await createAs(matchmaker.token, child('של שדכן', {
      _id: victim.body.profile._id,
      ownerUserId: holder.user.id,
    }));

    expect(response.status).toBe(201);
    expect(response.body.profile.ownerUserId).toBe('');
    expect((await Profile.findById(victim.body.profile._id)).ownerUserId).toBe(holder.user.id);
  });

  test('an account holder cannot link a partner it does not own on create', async () => {
    const holderA = await account('user');
    const holderB = await account('user');
    const otherChild = await createAs(holderB.token, child('בת של ב'));

    const response = await createAs(holderA.token, child('בן של א', {
      partnerProfileId: otherChild.body.profile._id,
    }));

    expect(response.status).toBe(403);
    expect(response.body.error).toBe('partner_forbidden');
  });
});

describe('partner links for staff', () => {
  test('a matchmaker cannot link a partner assigned to another matchmaker', async () => {
    const m1 = await account('matchmaker');
    const m2 = await account('matchmaker');
    const mine = await storeProfile({assignedMatchmaker: m1.user.id, fullName: 'שלי'});
    const theirs = await storeProfile({assignedMatchmaker: m2.user.id, fullName: 'שלהם'});

    const response = await editAs(m1.token, mine.id, {
      relationshipStatus: 'engaged',
      partnerName: 'שלהם',
      partnerProfileId: theirs.id,
      partnerOutsideApp: false,
    });

    expect(response.status).toBe(403);
    expect(response.body.error).toBe('partner_forbidden');
    expect((await Profile.findById(mine.id)).status).toBe('active');
    expect((await Profile.findById(theirs.id)).status).toBe('active');
  });

  test('a matchmaker engaging two of its candidates does not need matching owners', async () => {
    const matchmaker = await account('matchmaker');
    const holder = await account('user');
    const holderChild = await storeProfile({
      fullName: 'בת הורה',
      ownerUserId: holder.user.id,
      assignedMatchmaker: matchmaker.user.id,
      gender: 'female',
    });
    const candidate = await storeProfile({
      fullName: 'חתן של שדכן',
      assignedMatchmaker: matchmaker.user.id,
      gender: 'male',
    });

    const response = await editAs(matchmaker.token, candidate.id, {
      relationshipStatus: 'engaged',
      partnerName: 'בת הורה',
      partnerProfileId: holderChild.id,
      partnerOutsideApp: false,
    });

    expect(response.status).toBe(200);
    expect((await Profile.findById(candidate.id)).status).toBe('archived');
    expect(await Profile.findById(holderChild.id)).toMatchObject({
      status: 'archived',
      relationshipStatus: 'engaged',
      partnerProfileId: candidate.id,
    });
  });

  test('an admin may link profiles that belong to different owners', async () => {
    const admin = await account('admin');
    const holderA = await account('user');
    const holderB = await account('user');
    const childA = await storeProfile({fullName: 'א', ownerUserId: holderA.user.id});
    const childB = await storeProfile({fullName: 'ב', ownerUserId: holderB.user.id});

    const response = await editAs(admin.token, childA.id, {
      relationshipStatus: 'married',
      partnerName: 'ב',
      partnerProfileId: childB.id,
      partnerOutsideApp: false,
    });

    expect(response.status).toBe(200);
    expect((await Profile.findById(childB.id)).status).toBe('archived');
  });

  test('a matchmaker\'s meeting update never changes a same-named profile it cannot access', async () => {
    const m1 = await account('matchmaker');
    const m2 = await account('matchmaker');
    const mine = await storeProfile({
      assignedMatchmaker: m1.user.id,
      fullName: 'שלי',
      partnerName: 'נציג אחר',
    });
    const theirs = await storeProfile({assignedMatchmaker: m2.user.id, fullName: 'נציג אחר'});

    const response = await editAs(m1.token, mine.id, {
      meetingStatus: 'busy',
      meetingDate: '2030-01-01',
      meetingTime: '10:00',
      meetingLocation: 'מקום',
    });

    // The partner is not accessible, so the meeting cannot be synced to it.
    // It is refused instead of saved for one profile only.
    expect(response.status).toBe(409);
    expect(response.body.error).toBe('partner_sync_required');
    expect((await Profile.findById(mine.id)).meetingStatus).toBeFalsy();
    expect((await Profile.findById(theirs.id)).meetingStatus).toBeFalsy();
  });
});

describe('an unchanged partner link does not block edits', () => {
  test('a matchmaker can still edit a candidate whose linked partner was reassigned', async () => {
    const m1 = await account('matchmaker');
    const m2 = await account('matchmaker');
    const mine = await storeProfile({assignedMatchmaker: m1.user.id, fullName: 'שלי'});
    const theirs = await storeProfile({assignedMatchmaker: m1.user.id, fullName: 'שלהם'});
    await editAs(m1.token, mine.id, {partnerName: 'שלהם', partnerProfileId: theirs.id});
    await Profile.findById(theirs.id).then(doc => {
      doc.assignedMatchmaker = m2.user.id;
      return doc.save();
    });

    const response = await editAs(m1.token, mine.id, {
      fullName: 'שלי מעודכנת',
      partnerName: 'שלהם',
      partnerProfileId: theirs.id,
    });

    expect(response.status).toBe(200);
    expect((await Profile.findById(mine.id)).fullName).toBe('שלי מעודכנת');
  });
});

describe('partner synchronization is atomic', () => {
  test('when saving the partner fails, the edited profile is not saved either', async () => {
    const matchmaker = await account('matchmaker');
    const mine = await storeProfile({assignedMatchmaker: matchmaker.user.id, fullName: 'לא יישמר'});
    const partner = await storeProfile({assignedMatchmaker: matchmaker.user.id, fullName: 'שותפה'});

    const saveSpy = jest
      .spyOn(Profile, '_writeVersionedDocuments')
      .mockRejectedValueOnce(new Error('partner write failed'));

    const response = await editAs(matchmaker.token, mine.id, {
      relationshipStatus: 'married',
      partnerName: 'שותפה',
      partnerProfileId: partner.id,
      partnerOutsideApp: false,
    });

    expect(response.status).toBe(500);
    expect((await Profile.findById(mine.id)).status).toBe('active');
    expect((await Profile.findById(partner.id)).status).toBe('active');
    saveSpy.mockRestore();
  });
});

describe('candidate permission is confirmed for every new candidate', () => {
  const confirmed = (extra = {}) => child(extra.fullName || 'מועמדת', extra);

  test('an account holder registers a candidate with its own confirmation and it is stored', async () => {
    const holder = await account('user');

    const response = await createAs(holder.token, confirmed({fullName: 'ראשונה'}));

    expect(response.status).toBe(201);
    const stored = await Profile.findById(response.body.profile._id);
    expect(stored.candidatePermissionConfirmedAt).toBeInstanceOf(Date);
  });

  test('a second consecutive candidate without its own confirmation is rejected', async () => {
    const holder = await account('user');
    const first = await createAs(holder.token, confirmed({fullName: 'ראשונה'}));
    expect(first.status).toBe(201);

    const second = await createAs(holder.token, child('שנייה', {candidatePermissionConfirmed: false}));

    expect(second.status).toBe(400);
    expect(second.body.error).toBe('candidate_permission_required');
    expect(await Profile.find({fullName: 'שנייה'})).toHaveLength(0);
  });

  test('a confirmation given for one candidate does not carry over to the next', async () => {
    const holder = await account('user');
    await createAs(holder.token, confirmed({fullName: 'ראשונה'}));

    const withoutConsent = await createAs(holder.token, {...child('שנייה'), candidatePermissionConfirmed: false});
    const withConsent = await createAs(holder.token, confirmed({fullName: 'שלישית'}));

    expect(withoutConsent.status).toBe(400);
    expect(withConsent.status).toBe(201);
    expect(await Profile.find({fullName: 'שלישית'})).toHaveLength(1);
  });

  test('only a boolean true counts as confirmation', async () => {
    const holder = await account('user');

    const response = await createAs(holder.token, {...child('מחרוזת'), candidatePermissionConfirmed: 'true'});

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('candidate_permission_required');
  });

  test('the confirmation timestamp cannot be written by the client', async () => {
    const holder = await account('user');
    const created = await createAs(holder.token, confirmed({fullName: 'זיוף'}));
    const id = created.body.profile._id;

    await editAs(holder.token, id, {candidatePermissionConfirmedAt: '2000-01-01T00:00:00.000Z'});

    const stored = await Profile.findById(id);
    expect(stored.candidatePermissionConfirmedAt.getFullYear()).toBeGreaterThan(2000);
  });

  test('matchmakers creating candidates are not asked for the account holder confirmation', async () => {
    const matchmaker = await account('matchmaker');

    const response = await createAs(matchmaker.token, child('של שדכן'));

    expect(response.status).toBe(201);
  });
});

describe('emptying a stale partner children count', () => {
  const setup = async (matchStatus = ['1', '2']) => {
    const assigned = await account('matchmaker');
    const collaborator = await account('matchmaker');
    const profile = await storeProfile({
      assignedMatchmaker: assigned.user.id,
      collaborationMatchmaker: collaborator.user.id,
      city: 'בני ברק',
      matchStatus,
      matchCountOfChildren: [0, 3],
    });
    return {collaborator, profile};
  };

  const stored = async profile => Profile.findById(profile.id);

  const expectRefused = async (response, profile, status = 403) => {
    expect(response.status).toBe(status);
    const after = await stored(profile);
    expect(after.matchCountOfChildren).toEqual([0, 3]);
    expect(after.city).toBe('בני ברק');
  };

  test.each([[['1', '2']], [['3']], [[]], [undefined], [['single', 'divorced']]])(
    'a collaborator may empty it when the stored statuses are %j',
    async matchStatus => {
      const {collaborator, profile} = await setup(matchStatus ?? null);

      const response = await editAs(collaborator.token, profile.id, {
        matchCountOfChildren: '',
      });

      expect(response.status).toBe(200);
      expect((await stored(profile)).matchCountOfChildren).toBe('');
    },
  );

  test.each([
    [['4']],
    [['5']],
    [['1', '4']],
    [['widowerWithChildren']],
    [[5]],
    ['["4"]'],
    ['2,4'],
    [['אלמן +']],
    [['widowedWithChildrenStatus']],
    [[{id: 4}]],
  ])('stays protected when the stored statuses are %j', async matchStatus => {
    const {collaborator, profile} = await setup(matchStatus);

    const response = await editAs(collaborator.token, profile.id, {
      matchCountOfChildren: '',
    });

    await expectRefused(response, profile);
  });

  test.each([[null], [[]], [0], [' '], [false], [{}], [[0, 10]], ['[0,10]']])(
    'only an empty string is accepted, not %j',
    async value => {
      const {collaborator, profile} = await setup();

      const response = await editAs(collaborator.token, profile.id, {
        matchCountOfChildren: value,
      });

      await expectRefused(response, profile);
    },
  );

  test.each([
    {city: 'חיפה'},
    {fullName: 'שם אחר'},
    {phone: '0503777777'},
    {matchStatus: ['4']},
    {matchRangeAges: [18, 90]},
    {images: []},
  ])('the cleanup cannot carry another personal change: %j', async extra => {
    const {collaborator, profile} = await setup();

    const response = await editAs(collaborator.token, profile.id, {
      matchCountOfChildren: '',
      ...extra,
    });

    await expectRefused(response, profile);
  });

  test('statuses sent with the request cannot unlock an applicable count', async () => {
    const {collaborator, profile} = await setup(['4']);

    const response = await editAs(collaborator.token, profile.id, {
      matchStatus: ['1'],
      matchCountOfChildren: '',
    });

    await expectRefused(response, profile);
  });

  test('ownership and assignment fields sent along are ignored', async () => {
    const {collaborator, profile} = await setup();

    const response = await editAs(collaborator.token, profile.id, {
      matchCountOfChildren: '',
      ownerUserId: collaborator.user.id,
      _id: 'another',
      assignedMatchmaker: '',
    });

    expect(response.status).toBeLessThan(500);
    const after = await stored(profile);
    expect(after.ownerUserId).toBe('');
    expect(after.assignedMatchmaker).toBe(profile.assignedMatchmaker);
  });

  test.each(['matchmaker', 'user'])(
    'an unrelated %s cannot edit the profile at all',
    async role => {
      const {profile} = await setup();
      const stranger = await account(role);

      const response = await editAs(stranger.token, profile.id, {
        matchCountOfChildren: '',
      });

      await expectRefused(response, profile);
    },
  );

  test('a request without a session is rejected', async () => {
    const {profile} = await setup();

    const response = await request(app)
      .put(`/api/profiles/${profile.id}`)
      .send({matchCountOfChildren: ''});

    await expectRefused(response, profile, 401);
  });

  // Older app versions re-send the stored count unchanged, or leave it out.
  test.each([{matchCountOfChildren: [0, 3]}, {}])(
    'a collaborator using an older app can still save: %j',
    async body => {
      const {collaborator, profile} = await setup(['2']);

      const response = await editAs(collaborator.token, profile.id, {
        city: 'בני ברק',
        matchStatus: ['2'],
        ...body,
      });

      expect(response.status).toBe(200);
      expect((await stored(profile)).matchCountOfChildren).toEqual([0, 3]);
    },
  );
});

describe('first and last name', () => {
  const setup = async (fields = {fullName: 'שרה לאה כהן'}) => {
    const assigned = await account('matchmaker');
    const collaborator = await account('matchmaker');
    const profile = await storeProfile({
      assignedMatchmaker: assigned.user.id,
      collaborationMatchmaker: collaborator.user.id,
      ...fields,
    });
    return {assigned, collaborator, profile};
  };
  const stored = async profile => Profile.findById(profile.id);
  const parts = {firstName: 'שרה לאה', lastName: 'כהן'};

  test('create composes the full name from the parts', async () => {
    const matchmaker = await account('matchmaker');

    const response = await createAs(matchmaker.token, child(undefined, {
      firstName: ' שרה  לאה ',
      lastName: 'בן דוד',
      fullName: 'אחר',
    }));

    expect(response.status).toBe(201);
    expect(response.body.profile).toMatchObject({
      firstName: 'שרה לאה',
      lastName: 'בן דוד',
      fullName: 'שרה לאה בן דוד',
    });
  });

  test('an older app can still create with only a full name', async () => {
    const matchmaker = await account('matchmaker');

    const response = await createAs(matchmaker.token, child('רק שם מלא'));

    expect(response.status).toBe(201);
    expect(response.body.profile.fullName).toBe('רק שם מלא');
    expect(response.body.profile.firstName).toBeUndefined();
  });

  test.each([
    {firstName: 'שרה'},
    {lastName: 'כהן'},
    {firstName: 'שרה', lastName: '  '},
    {firstName: ['שרה'], lastName: 'כהן'},
    {firstName: {}, lastName: 'כהן'},
  ])('rejects incomplete or malformed parts: %j', async body => {
    const {assigned, profile} = await setup();

    const response = await editAs(assigned.token, profile.id, body);

    expect(response.status).toBe(400);
    expect((await stored(profile)).fullName).toBe('שרה לאה כהן');
  });

  test('the same name still counts as a duplicate when sent as parts', async () => {
    const matchmaker = await account('matchmaker');
    await createAs(matchmaker.token, child('שרה כהן'));

    const response = await createAs(matchmaker.token, child(undefined, {
      firstName: 'שרה',
      lastName: 'כהן',
    }));

    expect(response.status).toBe(409);
  });

  test('a rename by an older app clears the parts that no longer match', async () => {
    const {assigned, profile} = await setup({fullName: 'שרה לאה כהן', ...parts});

    await editAs(assigned.token, profile.id, {fullName: 'רבקה לוי'});

    expect(await stored(profile)).toMatchObject({
      fullName: 'רבקה לוי',
      firstName: '',
      lastName: '',
    });
  });

  test('an older app re-sending the same name keeps the parts', async () => {
    const {assigned, profile} = await setup({fullName: 'שרה לאה כהן', ...parts});

    await editAs(assigned.token, profile.id, {fullName: 'שרה לאה כהן'});

    expect(await stored(profile)).toMatchObject(parts);
  });

  test('a collaborator may not add name parts, even ones that spell the saved name', async () => {
    const {collaborator, profile} = await setup();

    const response = await editAs(collaborator.token, profile.id, {
      ...parts,
      fullName: 'שרה לאה כהן',
    });

    expect(response.status).toBe(403);
    expect((await stored(profile)).firstName).toBeUndefined();
  });

  test.each([
    [{firstName: 'רבקה', lastName: 'כהן'}],
    [{firstName: 'כהן', lastName: 'שרה לאה'}],
  ])('a collaborator cannot rename through the parts: %j', async body => {
    const {collaborator, profile} = await setup();

    const response = await editAs(collaborator.token, profile.id, body);

    expect(response.status).toBe(403);
    expect((await stored(profile)).fullName).toBe('שרה לאה כהן');
    expect((await stored(profile)).firstName).toBeUndefined();
  });

  test('a collaborator cannot re-split parts that are already saved', async () => {
    const {collaborator, profile} = await setup({fullName: 'שרה לאה כהן', ...parts});

    const response = await editAs(collaborator.token, profile.id, {
      firstName: 'שרה',
      lastName: 'לאה כהן',
    });

    expect(response.status).toBe(403);
    expect(await stored(profile)).toMatchObject(parts);
  });
});

describe('clearing saved fields', () => {
  const setup = async () => {
    const assigned = await account('matchmaker');
    const collaborator = await account('matchmaker');
    const profile = await storeProfile({
      assignedMatchmaker: assigned.user.id,
      collaborationMatchmaker: collaborator.user.id,
      rabbiName: 'הרב לוי',
      matchArea: ['1'],
      city: 'בני ברק',
    });
    return {assigned, collaborator, profile};
  };
  const stored = async profile => Profile.findById(profile.id);

  test.each([{rabbiName: ''}, {city: ''}])(
    'the assigned matchmaker may clear %j, and nothing else changes',
    async body => {
      const {assigned, profile} = await setup();

      const response = await editAs(assigned.token, profile.id, body);

      expect(response.status).toBe(200);
      expect(await stored(profile)).toMatchObject({matchArea: ['1'], ...body});
    },
  );

  test.each([{rabbiName: ''}, {matchArea: []}])(
    'a collaborator may not clear %j',
    async body => {
      const {collaborator, profile} = await setup();

      const response = await editAs(collaborator.token, profile.id, body);

      expect(response.status).toBe(403);
      expect(await stored(profile)).toMatchObject({
        rabbiName: 'הרב לוי',
        matchArea: ['1'],
      });
    },
  );

  test('a collaborator saving an unchanged card is not refused', async () => {
    const {collaborator, profile} = await setup();

    const response = await editAs(collaborator.token, profile.id, {});

    expect(response.status).toBe(200);
  });

  test.each([{fullName: ''}, {fullName: '  '}, {phone: ''}, {phone: null}])(
    'nobody may blank the identity: %j',
    async body => {
      const {assigned, profile} = await setup();

      const response = await editAs(assigned.token, profile.id, body);

      expect(response.status).toBe(400);
      expect(await stored(profile)).toMatchObject({
        fullName: 'שם',
        phone: '0503888888',
      });
    },
  );
});


describe('a name kept only in `name` cannot be emptied', () => {
  const setup = async () => {
    const assigned = await account('matchmaker');
    const profile = await storeProfile({
      fullName: undefined,
      name: 'רחל',
      assignedMatchmaker: assigned.user.id,
    });
    return {assigned, profile};
  };

  test.each([{name: ''}, {name: '   '}, {name: null}, {fullName: ''}])(
    '%j is refused',
    async body => {
      const {assigned, profile} = await setup();

      const response = await editAs(assigned.token, profile.id, body);

      expect(response.status).toBe(400);
      expect((await Profile.findById(profile.id)).name).toBe('רחל');
    },
  );

  test('emptying the unused `name` beside a full name is allowed', async () => {
    const assigned = await account('matchmaker');
    const profile = await storeProfile({
      name: 'רחל',
      assignedMatchmaker: assigned.user.id,
    });

    const response = await editAs(assigned.token, profile.id, {name: ''});

    expect(response.status).toBe(200);
  });
});

describe('required checkbox groups', () => {
  const setup = async (fields = {}) => {
    const assigned = await account('matchmaker');
    const profile = await storeProfile({
      assignedMatchmaker: assigned.user.id,
      education: ['1'],
      matchArea: ['1'],
      matchBeardType: ['1'],
      gender: 'female',
      ...fields,
    });
    return {assigned, profile};
  };

  test.each([
    [{education: []}],
    [{education: ''}],
    [{matchArea: '[]'}],
    [{matchBeardType: []}],
  ])('a saved selection cannot be emptied: %j', async body => {
    const {assigned, profile} = await setup();

    const response = await editAs(assigned.token, profile.id, body);

    expect(response.status).toBe(400);
    expect((await Profile.findById(profile.id)).education).toEqual(['1']);
  });

  test('a group that does not apply to the new gender may be emptied', async () => {
    const {assigned, profile} = await setup();

    const response = await editAs(assigned.token, profile.id, {
      gender: 'male',
      matchBeardType: [],
    });

    expect(response.status).toBe(200);
  });

  test('a card that never had a selection accepts an empty group from an older app', async () => {
    const {assigned, profile} = await setup({education: undefined});

    const response = await editAs(assigned.token, profile.id, {
      education: [],
      city: 'אשדוד',
    });

    expect(response.status).toBe(200);
  });

  test('create refuses a group sent empty and accepts one left out', async () => {
    const matchmaker = await account('matchmaker');

    const empty = await createAs(matchmaker.token, child('א', {matchStatus: []}));
    const omitted = await createAs(matchmaker.token, child('ב'));

    expect(empty.status).toBe(400);
    expect(empty.body.field).toBe('matchStatus');
    expect(omitted.status).toBe(201);
  });
});

describe('a collaborator and the status field', () => {
  const setup = async () => {
    const assigned = await account('matchmaker');
    const collaborator = await account('matchmaker');
    const profile = await storeProfile({
      assignedMatchmaker: assigned.user.id,
      collaborationMatchmaker: collaborator.user.id,
      status: 'active',
      maritalStatus: 'divorcedStatus',
    });
    return {assigned, collaborator, profile};
  };

  test.each(['singleStatus', 'divorcedWithChildren', ''])(
    'cannot change the marital status through status: %j',
    async status => {
      const {collaborator, profile} = await setup();

      const response = await editAs(collaborator.token, profile.id, {status});

      expect(response.status).toBe(403);
      expect((await Profile.findById(profile.id)).status).toBe('active');
    },
  );

  test.each(['divorcedStatus', 'divorced', 'active'])(
    'may still send %j',
    async status => {
      const {collaborator, profile} = await setup();

      const response = await editAs(collaborator.token, profile.id, {status});

      expect(response.status).toBe(200);
    },
  );
});

describe('the matchmaker phone on a card', () => {
  const phoneOf = async (token, id) =>
    (await request(app).get(`/api/profiles/${id}`).set(auth(token))).body
      .profile;

  test('is the assigned matchmaker account number, not a stale stored copy', async () => {
    const assigned = await account('matchmaker');
    const collaborator = await account('matchmaker');
    const admin = await account('admin');
    const profile = await storeProfile({
      assignedMatchmaker: assigned.user.id,
      collaborationMatchmaker: collaborator.user.id,
      matcherPhone: '0501111111',
    });

    for (const {token} of [assigned, collaborator, admin]) {
      expect(await phoneOf(token, profile.id)).toMatchObject({
        matcherPhone: assigned.user.phone,
        phone: '0503888888',
      });
    }
  });

  test('follows a reassignment and ignores a number sent by the client', async () => {
    const first = await account('matchmaker');
    const second = await account('matchmaker');
    const admin = await account('admin');
    const profile = await storeProfile({assignedMatchmaker: first.user.id});

    const response = await editAs(admin.token, profile.id, {
      assignedMatchmaker: second.user.id,
      matcherPhone: '0501111111',
    });

    expect(response.body.profile).toMatchObject({
      matcherPhone: second.user.phone,
      phone: '0503888888',
    });
  });

  test('is set on create from the creator, whatever the client sends', async () => {
    const matchmaker = await account('matchmaker');

    const response = await createAs(
      matchmaker.token,
      child('ג', {matcherPhone: '0501111111'}),
    );

    expect(response.body.profile).toMatchObject({
      matcherPhone: matchmaker.user.phone,
      phone: '0503999999',
    });
  });

  test('falls back to the stored number when the account has none to read', async () => {
    const admin = await account('admin');
    const profile = await storeProfile({
      assignedMatchmaker: 'deleted-user',
      matcherPhone: '0501111111',
    });

    expect((await phoneOf(admin.token, profile.id)).matcherPhone).toBe(
      '0501111111',
    );
  });
});
