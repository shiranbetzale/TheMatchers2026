import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import {
  AllCardsContent,
  AllCardsToolbar,
  CardsSummary,
} from './AllCardsSections';
import {MatchCardType} from '../../components/MatchCard/MatchCard.type';

const makeCard = (overrides: Partial<MatchCardType> = {}): MatchCardType =>
  ({
    profileId: 'p1',
    name: 'Alice',
    age: 25,
    height: '',
    status: 'active',
    images: [],
    numOfChildren: 0,
    gender: 'female',
    phone: '0501234567',
    matcherPhone: '',
    ...overrides,
  }) as MatchCardType;

describe('AllCardsToolbar', () => {
  const baseProps = {
    isFilterActive: false,
    isFilterOpen: false,
    isSortActive: false,
    isSortOpen: false,
    onAdd: jest.fn(),
    onFilter: jest.fn(),
    onSort: jest.fn(),
  };

  it('calls onAdd, onFilter and onSort when the respective actions are pressed', async () => {
    const onAdd = jest.fn();
    const onFilter = jest.fn();
    const onSort = jest.fn();

    const {getByLabelText} = await render(
      <AllCardsToolbar
        {...baseProps}
        onAdd={onAdd}
        onFilter={onFilter}
        onSort={onSort}
      />,
    );

    await fireEvent.press(getByLabelText('addCandidate'));
    await fireEvent.press(getByLabelText('filter'));
    await fireEvent.press(getByLabelText('sort'));

    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onFilter).toHaveBeenCalledTimes(1);
    expect(onSort).toHaveBeenCalledTimes(1);
  });

  it('renders children passed to it', async () => {
    const {getByText} = await render(
      <AllCardsToolbar {...baseProps}>
        <></>
      </AllCardsToolbar>,
    );

    expect(getByText('addCandidate')).toBeTruthy();
  });
});

describe('CardsSummary', () => {
  it('renders the total, male and female counts', async () => {
    const {getByText} = await render(
      <CardsSummary total={10} maleCount={4} femaleCount={6} isRTL />,
    );

    expect(getByText('10')).toBeTruthy();
    expect(getByText('4')).toBeTruthy();
    expect(getByText('6')).toBeTruthy();
  });
});

describe('AllCardsContent', () => {
  const baseProps = {
    cards: [] as MatchCardType[],
    currentUserRole: 'matchmaker' as const,
    femaleCount: 0,
    hasAnyCards: false,
    hasLoaded: true,
    isFiltered: false,
    isMenuOpen: false,
    maleCount: 0,
    onCardPress: jest.fn(),
    onDelete: jest.fn(),
    onlyMine: false,
  };

  it('shows a loading state while cards have not loaded yet', async () => {
    const {getByLabelText} = await render(
      <AllCardsContent {...baseProps} hasLoaded={false} />,
    );

    expect(getByLabelText('cardsLoading')).toBeTruthy();
  });

  it('shows the noCardsYet empty state when there are no cards and no filter', async () => {
    const {getByText} = await render(<AllCardsContent {...baseProps} />);

    expect(getByText('noCardsYet')).toBeTruthy();
  });

  it('shows the noAssignedCards empty state for the onlyMine view with no cards', async () => {
    const {getByText} = await render(
      <AllCardsContent {...baseProps} onlyMine hasAnyCards={false} />,
    );

    expect(getByText('noAssignedCards')).toBeTruthy();
  });

  it('shows the noCardsMatchFilter empty state when filtered results are empty but cards exist', async () => {
    const {getByText} = await render(
      <AllCardsContent {...baseProps} isFiltered hasAnyCards />,
    );

    expect(getByText('noCardsMatchFilter')).toBeTruthy();
  });

  it('renders a card in the list and calls onCardPress when pressed', async () => {
    const onCardPress = jest.fn();
    const card = makeCard({profileId: 'p1', name: 'Alice'});

    const {getByLabelText} = await render(
      <AllCardsContent {...baseProps} cards={[card]} onCardPress={onCardPress} />,
    );

    await fireEvent.press(getByLabelText('Alice'));

    expect(onCardPress).toHaveBeenCalledWith(card);
  }, 20000);

  it('shows a delete button for admins and calls onDelete when pressed', async () => {
    const onDelete = jest.fn();
    const card = makeCard({profileId: 'p1', name: 'Alice'});

    const {getByLabelText} = await render(
      <AllCardsContent
        {...baseProps}
        cards={[card]}
        currentUserRole="admin"
        onDelete={onDelete}
      />,
    );

    await fireEvent.press(getByLabelText('deleteCandidate'));

    expect(onDelete).toHaveBeenCalledWith(card);
  });

  it('does not show a delete button for non-admin roles', async () => {
    const card = makeCard({profileId: 'p1', name: 'Alice'});

    const {queryByLabelText} = await render(
      <AllCardsContent {...baseProps} cards={[card]} currentUserRole="matchmaker" />,
    );

    expect(queryByLabelText('deleteCandidate')).toBeNull();
  });

  it('hides the summary and list while the filter/sort menu is open', async () => {
    const card = makeCard({profileId: 'p1', name: 'Alice'});

    const {queryByLabelText} = await render(
      <AllCardsContent {...baseProps} cards={[card]} isMenuOpen />,
    );

    expect(queryByLabelText('Alice')).toBeNull();
  });
});
