process.env.JWT_SECRET = 'test-jwt-secret';

const request = require('supertest');

jest.mock('../config/firebase', () => require('../testUtils/mockFirebaseConfig'));
jest.mock('../services/pushNotifications', () => ({
  notifyProfileRelationshipStatus: jest.fn(async () => ({successCount: 1})),
}));
jest.mock('../services/meetingReminders', () => ({
  sendMeetingScheduledNotification: jest.fn(async () => ({successCount: 1})),
}));

const {resetFakeFirestore} = require('../testUtils/mockFirebaseConfig');
const {createTestApp, createAuthedUser} = require('../testUtils/testApp');
const User = require('../models/User');
const Profile = require('../models/Profile');
const Match = require('../models/Match');
const {sendMeetingScheduledNotification} = require('../services/meetingReminders');

const app = createTestApp('/api/profiles', require('./profiles'));
const matchApp = createTestApp('/api/matches', require('./matches'));

let counter = 0;
const matchmaker = () => {
  counter += 1;
  return createAuthedUser(User, {
    role: 'matchmaker',
    phone: `05011${String(counter).padStart(5, '0')}`,
    email: `cross-${counter}@example.test`,
  });
};
const card = (owner, fields = {}) => {
  counter += 1;
  return Profile.create({
    fullName: `כרטיס ${counter}`,
    phone: `05022${String(counter).padStart(5, '0')}`,
    status: 'active',
    relationshipStatus: '',
    assignedMatchmaker: owner.user.id,
    collaborationMatchmaker: '',
    ...fields,
  });
};
const put = (who, id, body) =>
  request(app)
    .put(`/api/profiles/${id}`)
    .set('Authorization', `Bearer ${who.token}`)
    .send(body);
const reload = profile => Profile.findById(profile.id);

// The exact bodies the app sends (saveMeetingToServer.ts).
const schedule = (partner, extra = {}) => ({
  reschedule: false,
  meetingStatus: 'busy',
  meetingDate: '2030-02-01T10:00:00.000Z',
  meetingTime: '18:00',
  meetingLocation: 'מקום',
  collaborationMatchmaker: partner.assignedMatchmaker,
  partnerName: partner.fullName,
  partnerProfileId: partner.id,
  ...extra,
});
const cancel = {
  reschedule: false,
  meetingStatus: 'available',
  meetingDate: '',
  meetingTime: '',
  meetingLocation: '',
  collaborationMatchmaker: '',
  partnerName: '',
  partnerProfileId: '',
};

let m1;
let m2;
let mine;
let theirs;

beforeEach(async () => {
  resetFakeFirestore();
  jest.clearAllMocks();
  m1 = await matchmaker();
  m2 = await matchmaker();
  mine = await card(m2);
  theirs = await card(m1, {city: 'ירושלים'});
});

describe('a matchmaker managing one side', () => {
  test('schedules a meeting with another matchmaker\'s candidate', async () => {
    const response = await put(m2, mine.id, schedule(theirs));

    expect(response.status).toBe(200);
    expect(await reload(theirs)).toMatchObject({
      meetingStatus: 'busy',
      meetingTime: '18:00',
      partnerProfileId: mine.id,
      city: 'ירושלים',
      assignedMatchmaker: m1.user.id,
      collaborationMatchmaker: '',
    });
    expect(await Match.find({})).toHaveLength(1);
    expect(sendMeetingScheduledNotification.mock.calls[0][1]).toHaveLength(2);
  });

  test('reschedules only with an explicit reschedule', async () => {
    await put(m2, mine.id, schedule(theirs));
    const change = schedule(theirs, {meetingTime: '20:00'});

    expect((await put(m2, mine.id, change)).status).toBe(409);
    expect((await put(m2, mine.id, {...change, reschedule: true})).status).toBe(200);
    expect((await reload(theirs)).meetingTime).toBe('20:00');
  });

  test('reschedules from the calendar, which sends no partner fields', async () => {
    await put(m2, mine.id, schedule(theirs));

    const response = await put(m2, mine.id, {
      meetingStatus: 'busy',
      meetingDate: '2030-02-02T10:00:00.000Z',
      meetingTime: '19:00',
      meetingLocation: 'מקום',
      reschedule: true,
    });

    expect(response.status).toBe(200);
    expect((await reload(theirs)).meetingTime).toBe('19:00');
  });

  test('cancels, releasing both cards', async () => {
    await put(m2, mine.id, schedule(theirs));

    expect((await put(m2, mine.id, cancel)).status).toBe(200);

    for (const profile of [mine, theirs]) {
      expect(await reload(profile)).toMatchObject({
        meetingStatus: 'available',
        partnerProfileId: '',
        partnerName: '',
      });
    }
    expect((await Match.find({}))[0].meetingStatus).toBe('available');
  });

  test('the other side can cancel from its own card', async () => {
    await put(m2, mine.id, schedule(theirs));

    expect((await put(m1, theirs.id, cancel)).status).toBe(200);
    expect((await reload(mine)).meetingStatus).toBe('available');
  });

  // The app clears the collaborator in the same request that cancels, which
  // for this matchmaker is what gives access to the card.
  test('the invited matchmaker can cancel from the card that invited them', async () => {
    await put(m2, mine.id, schedule(theirs));

    expect((await put(m1, mine.id, cancel)).status).toBe(200);
    expect((await reload(theirs)).meetingStatus).toBe('available');
    expect((await put(m1, mine.id, {meetingStatus: 'available'})).status).toBe(403);
  });

  test('cancel keeps the other matchmaker\'s own collaborator', async () => {
    const m3 = await matchmaker();
    theirs.collaborationMatchmaker = m3.user.id;
    await theirs.save();
    await put(m2, mine.id, schedule(theirs));

    await put(m2, mine.id, cancel);

    expect((await reload(theirs)).collaborationMatchmaker).toBe(m3.user.id);
  });

  test('replacing the partner releases the previous one', async () => {
    const other = await card(m1);
    await put(m2, mine.id, schedule(theirs));

    expect((await put(m2, mine.id, schedule(other))).status).toBe(200);
    expect(await reload(theirs)).toMatchObject({meetingStatus: 'available', partnerProfileId: ''});
    expect((await reload(other)).partnerProfileId).toBe(mine.id);
  });
});

describe('limits of meeting-only access', () => {
  test('the other card\'s personal details and status stay closed', async () => {
    await put(m2, mine.id, schedule(theirs));

    const edit = await put(m2, theirs.id, {city: 'חיפה'});
    const engage = await put(m2, theirs.id, {relationshipStatus: 'engaged'});
    const archive = await request(app)
      .post(`/api/profiles/${theirs.id}/archive`)
      .set('Authorization', `Bearer ${m2.token}`)
      .send({reason: 'married'});

    expect([edit.status, engage.status, archive.status]).toEqual([403, 403, 403]);
  });

  test.each([
    ['with the link', partner => ({relationshipStatus: 'engaged', partnerProfileId: partner.id, partnerName: partner.fullName})],
    ['with the existing link', () => ({relationshipStatus: 'married'})],
  ])('engagement %s is refused and changes nothing', async (_name, body) => {
    await put(m2, mine.id, schedule(theirs));

    const response = await put(m2, mine.id, body(theirs));

    expect(response.status).toBe(409);
    for (const profile of [mine, theirs]) {
      expect((await reload(profile)).status).toBe('active');
    }
  });

  test('archiving as married cannot reach the other card', async () => {
    await put(m2, mine.id, schedule(theirs));

    const response = await request(app)
      .post(`/api/profiles/${mine.id}/archive`)
      .set('Authorization', `Bearer ${m2.token}`)
      .send({reason: 'married'});

    expect(response.status).toBe(409);
    expect((await reload(theirs)).status).toBe('active');
  });

  test('a meeting request cannot carry an engagement', async () => {
    const response = await put(m2, mine.id, schedule(theirs, {relationshipStatus: 'engaged'}));

    expect(response.status).toBe(403);
    expect((await reload(theirs)).status).toBe('active');
  });

  test('a link without a meeting is refused', async () => {
    const response = await put(m2, mine.id, {partnerProfileId: theirs.id, partnerName: theirs.fullName});

    expect(response.status).toBe(403);
    expect((await reload(theirs)).partnerProfileId).toBeFalsy();
  });

  test('a matchmaker managing neither side is refused', async () => {
    const stranger = await matchmaker();

    expect((await put(stranger, mine.id, schedule(theirs))).status).toBe(403);
  });

  test.each([
    ['engaged', {relationshipStatus: 'engaged', status: 'archived'}],
    ['archived', {status: 'archived'}],
  ])('an %s candidate cannot be scheduled by either route', async (_name, state) => {
    Object.assign(theirs, state);
    await theirs.save();

    const profile = await put(m2, mine.id, schedule(theirs));
    const tracking = await request(matchApp)
      .put('/api/matches/tracking')
      .set('Authorization', `Bearer ${m2.token}`)
      .send({candidateId: mine.id, matchWithId: theirs.id, ...schedule(theirs)});

    expect([profile.status, tracking.status]).toEqual([403, 409]);
    expect((await reload(theirs)).meetingStatus).toBeFalsy();
  });

  test.each([
    ['with a third candidate', {partnerProfileId: 'someone-else'}, 'partner_already_linked'],
    ['outside the app', {partnerOutsideApp: true}, 'active_meeting_exists'],
  ])('a candidate already meeting %s is not overwritten', async (_name, state, code) => {
    Object.assign(theirs, {meetingStatus: 'busy', meetingDate: '2030-03-01', meetingTime: '09:00'}, state);
    await theirs.save();

    const response = await put(m2, mine.id, schedule(theirs));

    expect(response.status).toBe(409);
    expect(response.body.error).toBe(code);
    expect((await reload(theirs)).meetingTime).toBe('09:00');
  });

  test('two matchmakers booking the same candidate at once: one succeeds', async () => {
    const m3 = await matchmaker();
    const third = await card(m3);

    const responses = await Promise.all([
      put(m2, mine.id, schedule(theirs)),
      put(m3, third.id, schedule(theirs)),
    ]);

    expect(responses.map(response => response.status).sort()).toEqual([200, 409]);
    const winner = responses[0].status === 200 ? mine : third;
    expect((await reload(theirs)).partnerProfileId).toBe(winner.id);
  });
});
