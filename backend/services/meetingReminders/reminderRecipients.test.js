const {resetFakeFirestore} = require('../../testUtils/mockFirebaseConfig');

const User = require('../../models/User');
const {getReminderUserIds} = require('./reminderRecipients');

beforeEach(() => {
  resetFakeFirestore();
});

describe('getReminderUserIds', () => {
  test('uses the owning parent for a profile with an owner, even when a sibling account shares the phone', async () => {
    const owner = await new User({
      fullName: 'הורה',
      phone: '0501234567',
      email: 'owner@example.test',
      role: 'user',
      isActive: true,
    }).save();

    const ids = await getReminderUserIds({
      id: 'child-1',
      phone: '0501234567',
      ownerUserId: String(owner.id),
      assignedMatchmaker: 'matchmaker-1',
    });

    expect([...ids].sort()).toEqual([String(owner.id), 'matchmaker-1'].sort());
  });

  test('a legacy profile without an owner keeps the phone-based contact for reminders', async () => {
    const parent = await new User({
      fullName: 'הורה ישן',
      phone: '0501239999',
      email: 'legacy-parent@example.test',
      role: 'user',
      isActive: true,
    }).save();

    const ids = await getReminderUserIds({id: 'legacy', phone: '050-123-9999'});

    expect(ids).toEqual([String(parent.id)]);
  });

  test('a profile with an owner is not matched to another parent by phone', async () => {
    await new User({
      fullName: 'הורה אחר',
      phone: '0501230000',
      email: 'other-parent@example.test',
      role: 'user',
      isActive: true,
    }).save();

    const ids = await getReminderUserIds({
      id: 'child-2',
      phone: '0501230000',
      ownerUserId: 'someone-else',
    });

    expect(ids).toEqual(['someone-else']);
  });
});
