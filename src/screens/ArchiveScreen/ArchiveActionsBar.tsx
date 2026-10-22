import React from 'react';

import CustomFilter from '../../components/CustomFilter/CustomFilter';
import CustomOrderBy from '../../components/CustomOrderBy/CustomOrderBy';
import CardsToolbar from '../../components/CardsToolbar/CardsToolbar';

import {CardsFilterValues} from '../../components/CustomFilter/CustomFilter.type';
import {CardsSortValue} from '../../components/CustomOrderBy/CustomOrderBy.type';

import FilterSvg from '../../assets/images/filter.svg';
import OrderBySvg from '../../assets/images/orderBy.svg';

type ArchiveActionsBarProps = {
  isRTL: boolean;
  isShowFilter: boolean;
  isShowOrderBy: boolean;
  isFilterActive: boolean;
  isSortActive: boolean;
  toggleFilter: () => void;
  toggleOrderBy: () => void;
  filterValues: CardsFilterValues;
  nameOptions: {id: number; name: string; label: string}[];
  matcherOptions: {id: number; name: string; label: string}[];
  applyFilter: (values: CardsFilterValues) => void;
  resetFilter: () => void;
  sortValue: CardsSortValue;
  applySort: (value: CardsSortValue) => void;
  resetSort: () => void;
};

const ArchiveActionsBar = ({
  isRTL,
  isShowFilter,
  isShowOrderBy,
  isFilterActive,
  isSortActive,
  toggleFilter,
  toggleOrderBy,
  filterValues,
  nameOptions,
  matcherOptions,
  applyFilter,
  resetFilter,
  sortValue,
  applySort,
  resetSort,
}: ArchiveActionsBarProps) => (
  <CardsToolbar
    isRTL={isRTL}
    actions={[
      {
        key: 'filter',
        Icon: FilterSvg,
        isActive: isShowFilter,
        hasBadge: isFilterActive,
        onPress: toggleFilter,
      },
      {
        key: 'sort',
        Icon: OrderBySvg,
        isActive: isShowOrderBy,
        hasBadge: isSortActive,
        onPress: toggleOrderBy,
      },
    ]}>
    {isShowFilter && (
      <CustomFilter
        values={filterValues}
        nameOptions={nameOptions}
        matcherOptions={matcherOptions}
        onApply={applyFilter}
        onReset={resetFilter}
      />
    )}

    {isShowOrderBy && (
      <CustomOrderBy value={sortValue} onApply={applySort} onReset={resetSort} />
    )}
  </CardsToolbar>
);

export default ArchiveActionsBar;
