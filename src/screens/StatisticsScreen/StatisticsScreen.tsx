import React, {useCallback, useState} from 'react';
import {ScrollView, Text, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';

import HomeScreen from '../HomeScreen/HomeScreen';
import WhiteCard from '../../components/WhiteCard/WhiteCard';
import CustomText from '../../components/CustomText/CustomText';
import api from '../../services/api';
import {useLanguage} from '../../utils/LanguageProvider';
import {styles} from './StatisticsScreen.style';

type StatsSection = Record<string, number>;

type StatsResponse = {
  profiles?: StatsSection;
  users?: StatsSection;
  meetings?: StatsSection;
};

const sectionLabelKeys: Record<string, string> = {
  profiles: 'statsSectionProfiles',
  users: 'statsSectionUsers',
  meetings: 'statsSectionMeetings',
};

const statLabelKeys: Record<string, string> = {
  total: 'statTotal',
  active: 'statActive',
  inactive: 'statInactive',
  archived: 'statArchived',
  engaged: 'statEngaged',
  married: 'statMarried',
  admins: 'statAdmins',
  matchmakers: 'statMatchmakers',
  candidates: 'statCandidates',
  busy: 'statBusy',
  available: 'statAvailable',
};

const StatCard = ({label, value}: {label: string; value: number}) => (
  <View style={styles.statCard}>
    <Text style={styles.statValue}>{String(value)}</Text>
    <CustomText text={statLabelKeys[label] || label} customStyle={styles.statLabel} />
  </View>
);

const StatisticsScreen = () => {
  const {isRTL} = useLanguage();
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [error, setError] = useState('');

  const fetchStats = useCallback(async () => {
    try {
      setError('');
      const response = await api.get<{stats: StatsResponse}>('/api/stats');
      setStats(response.data?.stats || null);
    } catch (nextError) {
      console.warn('Failed to load statistics', nextError);
      setStats(null);
      setError('statisticsError');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchStats();
    }, [fetchStats]),
  );

  const sections = Object.entries(stats || {});

  return (
    <HomeScreen disableScroll>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.container}>
        <View style={styles.headerWrapper}>
          <CustomText text="statisticsTitle" customStyle={styles.title} />
          <CustomText text="statisticsSubtitle" customStyle={styles.subtitle} />
        </View>

        {error ? <CustomText text={error} customStyle={styles.errorText} /> : null}

        {sections.map(([sectionKey, sectionValue]) => (
          <WhiteCard key={sectionKey} customStyle={styles.sectionCard}>
            <CustomText
              text={sectionLabelKeys[sectionKey] || sectionKey}
              customStyle={styles.sectionTitle}
            />
            <View style={[styles.grid, isRTL ? styles.rowReverse : styles.row]}>
              {Object.entries(sectionValue || {}).map(([key, value]) => (
                <StatCard key={key} label={key} value={Number(value || 0)} />
              ))}
            </View>
          </WhiteCard>
        ))}
      </ScrollView>
    </HomeScreen>
  );
};

export default StatisticsScreen;
