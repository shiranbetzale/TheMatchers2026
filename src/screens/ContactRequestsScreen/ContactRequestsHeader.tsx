import React from 'react';
import {Text, View} from 'react-native';

import CustomText from '../../components/CustomText/CustomText';
import {styles} from './ContactRequestsScreen.style';

type ContactRequestsHeaderProps = {
  isRTL: boolean;
  stats: {total: number; unread: number; handled: number};
};

const ContactRequestsHeader = ({isRTL, stats}: ContactRequestsHeaderProps) => (
  <View style={styles.headerWrapper}>
    <CustomText text="contactRequests" customStyle={styles.title} />
    <CustomText text="contactRequestsSubtitle" customStyle={styles.subtitle} />

    <View style={[styles.statsRow, isRTL ? styles.rowReverse : styles.row]}>
      <View style={styles.statChip}>
        <Text style={styles.statValue}>{stats.total}</Text>
        <CustomText text="all" customStyle={styles.statLabel} />
      </View>
      <View style={styles.statChip}>
        <Text style={styles.statValue}>{stats.unread}</Text>
        <CustomText text="contactRequestNew" customStyle={styles.statLabel} />
      </View>
      <View style={styles.statChip}>
        <Text style={styles.statValue}>{stats.handled}</Text>
        <CustomText text="contactRequestHandled" customStyle={styles.statLabel} />
      </View>
    </View>
  </View>
);

export default ContactRequestsHeader;
