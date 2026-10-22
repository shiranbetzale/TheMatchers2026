import React from 'react';
import {View} from 'react-native';

import CustomText from '../CustomText/CustomText';
import {styles} from './StatsRow.style';

export type Stat = {
  value: string;
  label: string;
};

type StatsRowProps = {
  stats: Stat[];
  isRTL: boolean;
};

const StatsRow = ({stats, isRTL}: StatsRowProps) => (
  <View
    style={[
      styles.statsRow,
      isRTL ? styles.rowReverse : styles.row,
    ]}>
    {stats.map(stat => (
      <View key={stat.label} style={styles.chip}>
        <CustomText text={stat.value} customStyle={styles.value} />
        <CustomText text={stat.label} customStyle={styles.label} />
      </View>
    ))}
  </View>
);

export default StatsRow;
