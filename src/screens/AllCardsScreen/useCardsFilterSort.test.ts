import {renderHook} from '@testing-library/react-native';
import {useCardsFilterSort} from './useCardsFilterSort';
import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import {CardsFilterValues} from '../../components/CustomFilter/CustomFilter.type';

const makeCard = (overrides: Partial<MatchCardType> = {}): MatchCardType =>
  ({
    profileId: 'p1',
    name: 'Alice',
    city: 'TLV',
    gender: 'female',
    status: 'active',
    relationshipStatus: '',
    age: 25,
    matcherName: '',
    assignedMatchmaker: '',
    createdAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  }) as MatchCardType;

const renderFilterSort = async (
  cards: MatchCardType[],
  filterValues: CardsFilterValues = {},
  sessionUserId = 'user-1',
  sortValue: any = '',
) =>
  await renderHook(() =>
    useCardsFilterSort({cards, filterValues, sessionUserId, sortValue}),
  );

describe('useCardsFilterSort', () => {
  it('excludes archived and engaged/married cards from visible results', async () => {
    const cards = [
      makeCard({profileId: '1', status: 'archived'}),
      makeCard({profileId: '2', relationshipStatus: 'engaged'}),
      makeCard({profileId: '3', relationshipStatus: 'married'}),
      makeCard({profileId: '4'}),
    ];

    const {result} = await renderFilterSort(cards);

    expect(result.current.filteredAndSortedCards.map(c => c.profileId)).toEqual([
      '4',
    ]);
  });

  it('filters to only cards assigned to the session user when isMyCards is set', async () => {
    const cards = [
      makeCard({profileId: '1', assignedMatchmaker: 'user-1'}),
      makeCard({profileId: '2', assignedMatchmaker: 'user-2'}),
    ];

    const {result} = await renderFilterSort(cards, {isMyCards: true}, 'user-1');

    expect(result.current.filteredAndSortedCards.map(c => c.profileId)).toEqual([
      '1',
    ]);
  });

  it('returns no cards for isMyCards when there is no session user id', async () => {
    const cards = [makeCard({profileId: '1', assignedMatchmaker: 'user-1'})];

    const {result} = await renderFilterSort(cards, {isMyCards: true}, '');

    expect(result.current.filteredAndSortedCards).toEqual([]);
  });

  it('filters by case-insensitive partial name match', async () => {
    const cards = [
      makeCard({profileId: '1', name: 'Yonatan Cohen'}),
      makeCard({profileId: '2', name: 'Michal Levi'}),
    ];

    const {result} = await renderFilterSort(cards, {name: 'cohen'});

    expect(result.current.filteredAndSortedCards.map(c => c.profileId)).toEqual([
      '1',
    ]);
  });

  it('filters by city and gender', async () => {
    const cards = [
      makeCard({profileId: '1', city: 'Jerusalem', gender: 'male'}),
      makeCard({profileId: '2', city: 'Jerusalem', gender: 'female'}),
      makeCard({profileId: '3', city: 'Haifa', gender: 'male'}),
    ];

    const {result} = await renderFilterSort(cards, {city: 'jerus', gender: 'male'});

    expect(result.current.filteredAndSortedCards.map(c => c.profileId)).toEqual([
      '1',
    ]);
  });

  it('filters cards with no matcher when matcherName is the "noMatcher" sentinel', async () => {
    const cards = [
      makeCard({profileId: '1', matcherName: ''}),
      makeCard({profileId: '2', matcherName: 'Dana'}),
    ];

    const {result} = await renderFilterSort(cards, {matcherName: 'noMatcher'});

    expect(result.current.filteredAndSortedCards.map(c => c.profileId)).toEqual([
      '1',
    ]);
  });

  it('filters by a specific matcher name', async () => {
    const cards = [
      makeCard({profileId: '1', matcherName: 'Dana'}),
      makeCard({profileId: '2', matcherName: 'Ronit'}),
    ];

    const {result} = await renderFilterSort(cards, {matcherName: 'Dana'});

    expect(result.current.filteredAndSortedCards.map(c => c.profileId)).toEqual([
      '1',
    ]);
  });

  it('sorts by name using hebrew locale compare', async () => {
    const cards = [
      makeCard({profileId: '1', name: 'Zohar'}),
      makeCard({profileId: '2', name: 'Amit'}),
    ];

    const {result} = await renderFilterSort(cards, {}, 'user-1', 'sortName');

    expect(result.current.filteredAndSortedCards.map(c => c.profileId)).toEqual([
      '2',
      '1',
    ]);
  });

  it('sorts by age ascending and descending', async () => {
    const cards = [
      makeCard({profileId: '1', age: 30}),
      makeCard({profileId: '2', age: 20}),
    ];

    const asc = await renderFilterSort(cards, {}, 'user-1', 'sortAgeAsc');
    expect(
      asc.result.current.filteredAndSortedCards.map(c => c.profileId),
    ).toEqual(['2', '1']);

    const desc = await renderFilterSort(cards, {}, 'user-1', 'sortAgeDesc');
    expect(
      desc.result.current.filteredAndSortedCards.map(c => c.profileId),
    ).toEqual(['1', '2']);
  });

  it('sorts by createdAt descending (most recent first)', async () => {
    const cards = [
      makeCard({profileId: '1', createdAt: '2023-01-01T00:00:00.000Z'}),
      makeCard({profileId: '2', createdAt: '2024-06-01T00:00:00.000Z'}),
    ];

    const {result} = await renderFilterSort(cards, {}, 'user-1', 'sortCreatedAt');

    expect(result.current.filteredAndSortedCards.map(c => c.profileId)).toEqual([
      '2',
      '1',
    ]);
  });

  it('computes male and female counts from the filtered/sorted result', async () => {
    const cards = [
      makeCard({profileId: '1', gender: 'male'}),
      makeCard({profileId: '2', gender: 'female'}),
      makeCard({profileId: '3', gender: 'female'}),
    ];

    const {result} = await renderFilterSort(cards);

    expect(result.current.maleCount).toBe(1);
    expect(result.current.femaleCount).toBe(2);
  });

  it('builds deduplicated matcher options from non-empty matcher names', async () => {
    const cards = [
      makeCard({profileId: '1', matcherName: 'Dana'}),
      makeCard({profileId: '2', matcherName: 'Dana'}),
      makeCard({profileId: '3', matcherName: '  '}),
      makeCard({profileId: '4', matcherName: undefined}),
    ];

    const {result} = await renderFilterSort(cards);

    expect(result.current.matcherOptions).toEqual([
      {id: 1, name: 'matcherName', label: 'Dana'},
    ]);
  });

  it('builds sorted, deduplicated name options', async () => {
    const cards = [
      makeCard({profileId: '1', name: 'Zohar'}),
      makeCard({profileId: '2', name: 'Amit'}),
      makeCard({profileId: '3', name: 'Amit'}),
    ];

    const {result} = await renderFilterSort(cards);

    expect(result.current.nameOptions.map(o => o.label)).toEqual([
      'Amit',
      'Zohar',
    ]);
  });
});
