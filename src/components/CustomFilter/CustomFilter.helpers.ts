import {CardsFilterValues} from './CustomFilter.type';

export const hasActiveFilter = (filterValues: CardsFilterValues) =>
  Boolean(
    filterValues.isMyCards ||
      filterValues.name ||
      filterValues.city ||
      filterValues.gender ||
      filterValues.matcherName,
  );
