import React, {useMemo} from 'react';
import {RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import {StackNavigationProp} from '@react-navigation/stack';

import CustomFilter from '../../components/CustomFilter/CustomFilter';
import CustomOrderBy from '../../components/CustomOrderBy/CustomOrderBy';
import HomeScreen from '../HomeScreen/HomeScreen';
import {RootStackParamList} from '../../components/MainStackNavigation/MainStackNavigation.type';
import {AllCardsContent, AllCardsToolbar} from './AllCardsSections';
import {useCardsFilterSort} from './useCardsFilterSort';
import {hasActiveFilter} from '../../components/CustomFilter/CustomFilter.helpers';
import {useAllCardsData} from './useAllCardsData';
import {useAllCardsMenu} from './useAllCardsMenu';

type NavigationProp = StackNavigationProp<RootStackParamList>;
type AllCardsRouteProp = RouteProp<RootStackParamList, 'AllCardsScreen'>;

const AllCardsScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<AllCardsRouteProp>();
  const onlyMine = route.params?.onlyMine === true;

  const {sessionUserId, sessionRole, cards, hasLoadedCards, deleteCandidate} =
    useAllCardsData(onlyMine);

  const {
    isShowFilter,
    isShowOrderBy,
    filterValues,
    sortValue,
    closeMenus,
    toggleFilter,
    toggleOrderBy,
    applyFilter,
    resetFilter,
    applySort,
    resetSort,
    isMenuOpen,
  } = useAllCardsMenu();

  const {
    femaleCount,
    filteredAndSortedCards,
    maleCount,
    matcherOptions,
    nameOptions,
  } = useCardsFilterSort({
    cards,
    filterValues,
    sessionUserId,
    sortValue,
  });

  const isFilterActive = useMemo(
    () => onlyMine || hasActiveFilter(filterValues),
    [filterValues, onlyMine],
  );
  const isSortActive = Boolean(sortValue);

  const addNewCandidate = () => {
    closeMenus();
    navigation.navigate('Wizard', {
      mode: 'create',
      resetToken: Date.now(),
    });
  };

  return (
    <HomeScreen
      pinChildren={
        <AllCardsToolbar
          isFilterActive={isFilterActive}
          isFilterOpen={isShowFilter}
          isSortActive={isSortActive}
          isSortOpen={isShowOrderBy}
          onAdd={addNewCandidate}
          onFilter={toggleFilter}
          onSort={toggleOrderBy}>
          {isShowFilter && (
            <CustomFilter
              values={{
                ...filterValues,
                isMyCards: onlyMine ? true : filterValues.isMyCards,
              }}
              isMyCards={onlyMine}
              nameOptions={nameOptions}
              matcherOptions={matcherOptions}
              onApply={applyFilter}
              onReset={resetFilter}
            />
          )}

          {isShowOrderBy && (
            <CustomOrderBy
              value={sortValue}
              onApply={applySort}
              onReset={resetSort}
            />
          )}
        </AllCardsToolbar>
      }>
      <AllCardsContent
        cards={filteredAndSortedCards}
        femaleCount={femaleCount}
        hasAnyCards={cards.length > 0}
        hasLoaded={hasLoadedCards}
        isFiltered={isFilterActive}
        isMenuOpen={isMenuOpen}
        maleCount={maleCount}
        onlyMine={onlyMine}
        currentUserRole={sessionRole}
        onDelete={deleteCandidate}
        onCardPress={card => navigation.navigate('MatchCardsScreen', {card})}
      />
    </HomeScreen>
  );
};

export default AllCardsScreen;
