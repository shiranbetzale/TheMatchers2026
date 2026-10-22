import {useMemo, useState} from 'react';

import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import {CardsFilterValues} from '../../components/CustomFilter/CustomFilter.type';
import {CardsSortValue} from '../../components/CustomOrderBy/CustomOrderBy.type';
import {hasActiveFilter} from '../../components/CustomFilter/CustomFilter.helpers';
import {NO_MATCHER_FILTER_VALUE} from './ArchiveScreen.helpers';

export const useArchiveFilters = (archivedCards: MatchCardType[]) => {
  const [isShowFilter, setIsShowFilter] = useState(false);
  const [isShowOrderBy, setIsShowOrderBy] = useState(false);
  const [filterValues, setFilterValues] = useState<CardsFilterValues>({});
  const [sortValue, setSortValue] = useState<CardsSortValue>('');

  const matcherOptions = useMemo(() => {
    const matcherNames = Array.from(
      new Set(
        archivedCards
          .map(card => card.matcherName?.trim())
          .filter((name): name is string => Boolean(name)),
      ),
    );

    return matcherNames.map((matcherName, index) => ({
      id: index + 1,
      name: 'matcherName',
      label: matcherName,
    }));
  }, [archivedCards]);

  const nameOptions = useMemo(() => {
    const names = Array.from(
      new Set(
        archivedCards
          .map(card => card.name?.trim())
          .filter((name): name is string => Boolean(name)),
      ),
    );

    return names
      .sort((a, b) => a.localeCompare(b, 'he'))
      .map((name, index) => ({
        id: index + 1,
        name: 'name',
        label: name,
      }));
  }, [archivedCards]);

  const filteredAndSortedCards = useMemo(() => {
    return [...archivedCards]
      .filter(card => {
        const byName = filterValues.name
          ? String(card.name || '')
              .toLowerCase()
              .includes(filterValues.name.toLowerCase())
          : true;

        const byCity = filterValues.city
          ? String(card.city || '')
              .toLowerCase()
              .includes(filterValues.city.toLowerCase())
          : true;

        const byGender = filterValues.gender
          ? card.gender === filterValues.gender
          : true;

        const byMatcher =
          filterValues.matcherName === NO_MATCHER_FILTER_VALUE
            ? !String(card.matcherName || '').trim()
            : filterValues.matcherName
              ? String(card.matcherName || '') === filterValues.matcherName
              : true;

        return byName && byCity && byGender && byMatcher;
      })
      .sort((a, b) => {
        if (sortValue === 'sortName') {
          return String(a.name || '').localeCompare(String(b.name || ''), 'he');
        }

        if (sortValue === 'sortAgeAsc') {
          return (a.age || 0) - (b.age || 0);
        }

        if (sortValue === 'sortAgeDesc') {
          return (b.age || 0) - (a.age || 0);
        }

        if (sortValue === 'sortCreatedAt') {
          const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;

          return bTime - aTime;
        }

        return 0;
      });
  }, [archivedCards, filterValues, sortValue]);

  const {engagedCount, marriedCount} = useMemo(() => {
    return {
      engagedCount: filteredAndSortedCards.filter(
        card => card.relationshipStatus === 'engaged',
      ).length,
      marriedCount: filteredAndSortedCards.filter(
        card => card.relationshipStatus === 'married',
      ).length,
    };
  }, [filteredAndSortedCards]);

  const toggleFilter = () => {
    setIsShowOrderBy(false);
    setIsShowFilter(prev => !prev);
  };

  const toggleOrderBy = () => {
    setIsShowFilter(false);
    setIsShowOrderBy(prev => !prev);
  };

  const closeMenus = () => {
    setIsShowFilter(false);
    setIsShowOrderBy(false);
  };

  const applyFilter = (values: CardsFilterValues) => {
    setFilterValues(values);
    closeMenus();
  };

  const resetFilter = () => {
    setFilterValues({});
    closeMenus();
  };

  const applySort = (value: CardsSortValue) => {
    setSortValue(value);
    closeMenus();
  };

  const resetSort = () => {
    setSortValue('');
    closeMenus();
  };

  const isMenuOpen = isShowFilter || isShowOrderBy;
  const isFilterActive = hasActiveFilter(filterValues);
  const isSortActive = Boolean(sortValue);

  return {
    isShowFilter,
    isShowOrderBy,
    isFilterActive,
    isSortActive,
    filterValues,
    sortValue,
    matcherOptions,
    nameOptions,
    filteredAndSortedCards,
    engagedCount,
    marriedCount,
    toggleFilter,
    toggleOrderBy,
    closeMenus,
    applyFilter,
    resetFilter,
    applySort,
    resetSort,
    isMenuOpen,
  };
};
