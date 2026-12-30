require('../testUtils/mockFirebaseConfig');

const {buildLegacyOwnershipReport} = require('./legacyProfileOwnershipReport');

describe('buildLegacyOwnershipReport', () => {
  const parents = [
    {id: 'parent-1', role: 'user', phone: '050-111-2222', isActive: true},
    {id: 'parent-2', role: 'user', phone: '0501112222', isActive: true},
    {id: 'matchmaker-1', role: 'matchmaker', phone: '0502223333', isActive: true},
  ];

  test('lists only profiles without an owner and never assigns one', () => {
    const profiles = [
      {id: 'owned', fullName: 'בעלים', phone: '0501112222', ownerUserId: 'parent-1'},
      {id: 'legacy', fullName: 'ישנה', phone: '0501112222', status: 'active'},
    ];

    const report = buildLegacyOwnershipReport({profiles, parents});

    expect(report.unownedCount).toBe(1);
    expect(report.unowned[0].profileId).toBe('legacy');
    expect(profiles[1].ownerUserId).toBeUndefined();
  });

  test('shows phone matches as a hint for review, not as ownership', () => {
    const report = buildLegacyOwnershipReport({
      profiles: [{id: 'legacy', phone: '050 111 2222'}],
      parents,
    });

    expect(report.unowned[0].phoneMatchesParentAccounts).toEqual([
      'parent-1',
      'parent-2',
    ]);
  });

  test('ignores matchmaker accounts when looking for phone hints', () => {
    const report = buildLegacyOwnershipReport({
      profiles: [{id: 'legacy', phone: '0502223333'}],
      parents,
    });

    expect(report.unowned[0].phoneMatchesParentAccounts).toEqual([]);
  });
});
