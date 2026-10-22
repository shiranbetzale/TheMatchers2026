import {useCallback, useState} from 'react';
import {useFocusEffect} from '@react-navigation/native';

import {CardsFilterValues} from '../../components/CustomFilter/CustomFilter.type';
import {CardsSortValue} from '../../components/CustomOrderBy/CustomOrderBy.type';

export const useAllCardsMenu = () => {
  const [isShowFilter, setIsShowFilter] = useState(false);
  const [isShowOrderBy, setIsShowOrderBy] = useState(false);
  const [filterValues, setFilterValues] = useState<CardsFilterValues>({});
  const [sortValue, setSortValue] = useState<CardsSortValue>('');

  useFocusEffect(
    useCallback(() => {
      setIsShowFilter(false);
      setIsShowOrderBy(false);
    }, []),
  );

  const closeMenus = () => {
    setIsShowFilter(false);
    setIsShowOrderBy(false);
  };

  const toggleFilter = () => {
    setIsShowOrderBy(false);
    setIsShowFilter(prev => !prev);
  };

  const toggleOrderBy = () => {
    setIsShowFilter(false);
    setIsShowOrderBy(prev => !prev);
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

  return {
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
  };
};
