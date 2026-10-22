import React from 'react';
import StatsRow from '../../../components/StatsRow/StatsRow';

export const CardsSummary = ({
  femaleCount,
  maleCount,
  total,
  isRTL,
}: {
  femaleCount: number;
  maleCount: number;
  total: number;
  isRTL: boolean;
}) => (
  <StatsRow
    isRTL={isRTL}
    stats={[
      {value: `${total}`, label: 'cardsCount'},
      {value: `${maleCount}`, label: 'male'},
      {value: `${femaleCount}`, label: 'female'},
    ]}
  />
);
