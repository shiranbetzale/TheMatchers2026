import React, {ReactNode} from 'react';
import FilterSvg from '../../../assets/images/filter.svg';
import OrderBySvg from '../../../assets/images/orderBy.svg';
import UserAddSvg from '../../../assets/images/userAdd.svg';
import {useLanguage} from '../../../utils/LanguageProvider';
import CardsToolbar from '../../../components/CardsToolbar/CardsToolbar';

type ToolbarProps = {
  children?: ReactNode;
  isFilterActive: boolean;
  isFilterOpen: boolean;
  isSortActive: boolean;
  isSortOpen: boolean;
  onAdd: () => void;
  onFilter: () => void;
  onSort: () => void;
};

export const AllCardsToolbar = ({
  children,
  isFilterActive,
  isFilterOpen,
  isSortActive,
  isSortOpen,
  onAdd,
  onFilter,
  onSort,
}: ToolbarProps) => {
  const {isRTL} = useLanguage();

  return (
    <CardsToolbar
      isRTL={isRTL}
      actions={[
        {key: 'addCandidate', Icon: UserAddSvg, isActive: false, hasBadge: false, onPress: onAdd},
        {key: 'filter', Icon: FilterSvg, isActive: isFilterOpen, hasBadge: isFilterActive, onPress: onFilter},
        {key: 'sort', Icon: OrderBySvg, isActive: isSortOpen, hasBadge: isSortActive, onPress: onSort},
      ]}>
      {children}
    </CardsToolbar>
  );
};
