import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import {
  ChildItem,
  getCandidateImage,
  getChildStatusKey,
  hasChildId,
  sortChildren,
} from './ChildrenScreen.helpers';

const card = (overrides: Partial<MatchCardType> = {}): MatchCardType =>
  ({
    profileId: 'child-1',
    name: 'Dana',
    age: 20,
    height: '',
    status: '',
    images: [],
    numOfChildren: 0,
    gender: 'female',
    phone: '0501234567',
    matcherPhone: '',
    ...overrides,
  }) as MatchCardType;

describe('getChildStatusKey', () => {
  it('shows an active child as active', () => {
    expect(getChildStatusKey({card: card(), isArchived: false})).toBe(
      'childStatusActive',
    );
  });

  it('shows an archived child without a relationship as archived', () => {
    expect(getChildStatusKey({card: card(), isArchived: true})).toBe(
      'childStatusArchived',
    );
  });

  it('shows the relationship status when the child is engaged or married', () => {
    expect(
      getChildStatusKey({
        card: card({relationshipStatus: 'engaged'}),
        isArchived: true,
      }),
    ).toBe('childStatusEngaged');
    expect(
      getChildStatusKey({
        card: card({relationshipStatus: 'married'}),
        isArchived: true,
      }),
    ).toBe('childStatusMarried');
  });
});

describe('sortChildren', () => {
  it('lists children still in matching before archived ones', () => {
    const items: ChildItem[] = [
      {card: card({profileId: 'old', name: 'Old'}), isArchived: true},
      {card: card({profileId: 'new', name: 'New'}), isArchived: false},
    ];

    expect(sortChildren(items).map(item => item.card.profileId)).toEqual([
      'new',
      'old',
    ]);
  });

  it('does not change the input order', () => {
    const items: ChildItem[] = [
      {card: card({profileId: 'a'}), isArchived: true},
      {card: card({profileId: 'b'}), isArchived: false},
    ];

    sortChildren(items);

    expect(items[0].card.profileId).toBe('a');
  });
});

describe('hasChildId', () => {
  it('keeps only cards that carry a profile id', () => {
    expect(hasChildId({card: card({profileId: 'x'}), isArchived: false})).toBe(true);
    expect(hasChildId({card: card({profileId: ''}), isArchived: false})).toBe(false);
  });
});

describe('getCandidateImage', () => {
  it('uses the main photo when it is set', () => {
    expect(
      getCandidateImage({
        card: {images: ['a.jpg', 'b.jpg'], mainImageIndex: 1} as never,
        isArchived: false,
      }),
    ).toBe('b.jpg');
  });

  it('falls back to the first photo when the main index is out of range', () => {
    expect(
      getCandidateImage({
        card: {images: ['a.jpg'], mainImageIndex: 5} as never,
        isArchived: false,
      }),
    ).toBe('a.jpg');
  });

  it('returns empty when there is no photo, so the default avatar is shown', () => {
    expect(
      getCandidateImage({card: {images: []} as never, isArchived: false}),
    ).toBe('');
  });
});
