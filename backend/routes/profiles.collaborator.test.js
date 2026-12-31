const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser} = require('../testUtils/testApp');

jest.mock('../services/pushNotifications', () => ({
  notifyProfileCreated: jest.fn(async () => ({successCount: 1})),
  notifyProfileRelationshipStatus: jest.fn(async () => ({successCount: 1})),
}));
jest.mock('../services/meetingReminders', () => ({
  sendMeetingScheduledNotification: jest.fn(async () => ({successCount: 1})),
}));

const request = require('supertest');
const User = require('../models/User');
const Profile = require('../models/Profile');

const app = createTestApp('/api/profiles', require('./profiles'));

let counter = 0;
const account = (role = 'matchmaker') => {
  counter += 1;
  return createAuthedUser(User, {
    role,
    phone: `05044${String(counter).padStart(5, '0')}`,
    email: `collab-${counter}@example.test`,
  });
};
const card = (fields = {}) => {
  counter += 1;
  return Profile.create({
    fullName: `כרטיס ${counter}`,
    phone: `05055${String(counter).padStart(5, '0')}`,
    gender: 'female',
    status: 'active',
    relationshipStatus: '',
    collaborationMatchmaker: '',
    ...fields,
  });
};
const call = (who, method, path, body) =>
  request(app)
    [method](`/api/profiles/${path}`)
    .set('Authorization', `Bearer ${who.token}`)
    .send(body);
const put = (who, profile, body) => call(who, 'put', profile.id, body);
const reload = profile => Profile.findById(profile.id);

let assigned;
let collaborator;
let admin;
let third;
let mine;

beforeEach(async () => {
  resetFakeFirestore();
  jest.clearAllMocks();
  assigned = await account();
  collaborator = await account();
  third = await account();
  admin = await account('admin');
  mine = await card({
    assignedMatchmaker: assigned.user.id,
    collaborationMatchmaker: collaborator.user.id,
  });
});

const meetingWith = (partner, collaborationMatchmaker) => ({
  meetingStatus: 'busy',
  meetingDate: '2030-02-01T10:00:00.000Z',
  meetingTime: '18:00',
  meetingLocation: 'מקום',
  partnerName: partner.fullName,
  partnerProfileId: partner.id,
  collaborationMatchmaker,
});

describe('choosing the collaborating matchmaker', () => {
  test('a collaborator cannot hand the card to someone else', async () => {
    const response = await put(collaborator, mine, {
      collaborationMatchmaker: third.user.id,
    });

    expect(response.status).toBe(403);
    expect((await reload(mine)).collaborationMatchmaker).toBe(collaborator.user.id);
  });

  test('a collaborator may leave the card', async () => {
    const response = await put(collaborator, mine, {collaborationMatchmaker: ''});

    expect(response.status).toBe(200);
    expect((await reload(mine)).collaborationMatchmaker).toBe('');
  });

  test.each(['assigned', 'admin'])('the %s may change it', async who => {
    const actor = who === 'admin' ? admin : assigned;

    const response = await put(actor, mine, {
      collaborationMatchmaker: third.user.id,
    });

    expect(response.status).toBe(200);
    expect((await reload(mine)).collaborationMatchmaker).toBe(third.user.id);
  });

  test('a collaborator\'s meeting goes through without changing it', async () => {
    const theirs = await card({assignedMatchmaker: third.user.id, gender: 'male'});

    const response = await put(
      collaborator,
      mine,
      meetingWith(theirs, third.user.id),
    );

    expect(response.status).toBe(200);
    expect((await reload(mine))).toMatchObject({
      meetingStatus: 'busy',
      collaborationMatchmaker: collaborator.user.id,
    });
    expect((await reload(theirs)).collaborationMatchmaker).toBe('');
  });

  test('pairing does not rewrite the collaborator of a card the caller only collaborates on', async () => {
    const partner = await card({
      assignedMatchmaker: third.user.id,
      collaborationMatchmaker: assigned.user.id,
      gender: 'male',
    });

    for (const body of [
      meetingWith(partner, assigned.user.id),
      {
        relationshipStatus: 'engaged',
        partnerProfileId: partner.id,
        partnerName: partner.fullName,
      },
    ]) {
      expect((await put(assigned, mine, body)).status).toBe(200);
      expect((await reload(partner)).collaborationMatchmaker).toBe(assigned.user.id);
    }
  });

  test('ending a relationship can only take that collaboration away', async () => {
    const partner = await card({
      assignedMatchmaker: third.user.id,
      collaborationMatchmaker: assigned.user.id,
      gender: 'male',
    });
    await put(assigned, mine, {
      relationshipStatus: 'engaged',
      partnerProfileId: partner.id,
      partnerName: partner.fullName,
    });

    const response = await put(assigned, mine, {
      status: 'active',
      maritalStatus: 'singleStatus',
      relationshipStatus: '',
    });

    expect(response.status).toBe(200);
    // Unpairing removes the caller from the other card. It never adds anyone.
    expect(await reload(partner)).toMatchObject({
      collaborationMatchmaker: '',
      status: 'archived',
      archivedReason: 'pending_status',
    });
  });
});

describe('archiving and restoring', () => {
  const archived = () =>
    card({
      assignedMatchmaker: assigned.user.id,
      collaborationMatchmaker: collaborator.user.id,
      status: 'archived',
      archivedReason: 'other',
      maritalStatus: 'singleStatus',
    });

  test.each(['archive', 'unarchive'])(
    'the %s route is refused to a collaborator',
    async route => {
      const response = await call(collaborator, 'post', `${mine.id}/archive`, {});
      const result =
        route === 'unarchive'
          ? await call(collaborator, 'patch', `${mine.id}/unarchive`)
          : response;

      expect(result.status).toBe(403);
      expect((await reload(mine)).status).toBe('active');
    },
  );

  test.each(['assigned', 'admin'])('the %s may archive and restore', async who => {
    const actor = who === 'admin' ? admin : assigned;

    expect((await call(actor, 'post', `${mine.id}/archive`, {})).status).toBe(200);
    expect((await call(actor, 'patch', `${mine.id}/unarchive`, {maritalStatus: 'singleStatus'})).status).toBe(200);
  });

  test.each([{status: 'archived'}, {archivedReason: 'other'}])(
    'a collaborator cannot archive through an edit: %j',
    async body => {
      const response = await put(collaborator, mine, body);

      expect(response.status).toBe(403);
      expect((await reload(mine)).status).toBe('active');
    },
  );

  test('a collaborator cannot restore through an edit', async () => {
    const profile = await archived();

    const response = await put(collaborator, profile, {status: 'active'});

    expect(response.status).toBe(403);
    expect((await reload(profile)).status).toBe('archived');
  });

  test.each([{}, {status: 'singleStatus'}, {meetingStatus: 'available'}])(
    'a collaborator saving an archived card leaves it archived: %j',
    async body => {
      const profile = await archived();

      const response = await put(collaborator, profile, body);

      expect(response.status).toBe(200);
      expect((await reload(profile))).toMatchObject({
        status: 'archived',
        collaborationMatchmaker: collaborator.user.id,
      });
    },
  );

  test('a collaborator may record an engagement, but not undo it', async () => {
    const partner = await card({
      assignedMatchmaker: collaborator.user.id,
      gender: 'male',
    });

    const engage = await put(collaborator, mine, {
      relationshipStatus: 'engaged',
      partnerProfileId: partner.id,
      partnerName: partner.fullName,
    });
    const undo = await put(collaborator, mine, {relationshipStatus: ''});

    expect([engage.status, undo.status]).toEqual([200, 403]);
    expect((await reload(mine))).toMatchObject({
      status: 'archived',
      relationshipStatus: 'engaged',
      collaborationMatchmaker: collaborator.user.id,
    });
  });
});

describe('a stale children count on a male Cohen card', () => {
  const setup = fields =>
    card({
      assignedMatchmaker: assigned.user.id,
      collaborationMatchmaker: collaborator.user.id,
      gender: 'male',
      isCohen: 'true',
      matchStatus: ['1', '5'],
      matchCountOfChildren: [0, 2],
      ...fields,
    });

  test('may be emptied by a collaborator, since divorced is not offered', async () => {
    const profile = await setup();

    const response = await put(collaborator, profile, {matchCountOfChildren: ''});

    expect(response.status).toBe(200);
  });

  test.each([
    [{matchStatus: ['4', '5']}],
    [{isCohen: 'false'}],
    [{gender: 'female'}],
  ])('stays protected when the count applies: %j', async fields => {
    const profile = await setup(fields);

    const response = await put(collaborator, profile, {matchCountOfChildren: ''});

    expect(response.status).toBe(403);
    expect((await reload(profile)).matchCountOfChildren).toEqual([0, 2]);
  });

  test('cannot be unlocked by values sent with the request', async () => {
    const profile = await setup({isCohen: 'false'});

    const response = await put(collaborator, profile, {
      matchCountOfChildren: '',
      isCohen: 'true',
    });

    expect(response.status).toBe(403);
  });
});

describe('saved ranges cannot be emptied', () => {
  test.each([
    [{matchRangeAges: ''}],
    [{matchRangeHeights: []}],
    [{matchCountOfChildren: ''}],
  ])('%j', async body => {
    const profile = await card({
      assignedMatchmaker: assigned.user.id,
      matchStatus: ['4'],
      matchRangeAges: [20, 30],
      matchRangeHeights: [160, 170],
      matchCountOfChildren: [0, 2],
    });

    expect((await put(assigned, profile, body)).status).toBe(400);
  });
});
