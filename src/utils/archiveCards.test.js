import {isArchivedCard} from './archiveCards';

describe('isArchivedCard', () => {
  test('returns true when status is archived', () => {
    expect(isArchivedCard({status: 'archived'})).toBe(true);
    expect(isArchivedCard({status: 'Archived'})).toBe(true);
  });

  test('returns true when relationshipStatus is engaged or married', () => {
    expect(isArchivedCard({relationshipStatus: 'engaged'})).toBe(true);
    expect(isArchivedCard({relationshipStatus: 'MARRIED'})).toBe(true);
  });

  test('returns false for an active single card', () => {
    expect(isArchivedCard({status: 'active', relationshipStatus: ''})).toBe(false);
  });

  test('returns false when fields are missing entirely', () => {
    expect(isArchivedCard({})).toBe(false);
  });
});
