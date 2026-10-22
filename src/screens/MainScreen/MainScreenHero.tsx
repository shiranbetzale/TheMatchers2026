import React from 'react';
import {View} from 'react-native';

import CustomText from '../../components/CustomText/CustomText';
import WhiteCard from '../../components/WhiteCard/WhiteCard';
import StatsRow from '../../components/StatsRow/StatsRow';
import {styles} from './MainScreen.style';

type MainScreenHeroProps = {
  isRTL: boolean;
  matcherName: string;
  hasLoadedProfiles: boolean;
  activeCardsCount: number;
  addedThisWeekCount: number;
  engagedThroughAppCount: number;
  marriedThroughAppCount: number;
};

const MainScreenHero = ({
  isRTL,
  matcherName,
  hasLoadedProfiles,
  activeCardsCount,
  addedThisWeekCount,
  engagedThroughAppCount,
  marriedThroughAppCount,
}: MainScreenHeroProps) => (
  <WhiteCard customStyle={styles.heroCard}>
    <View
      style={[styles.heroTextBlock, isRTL ? styles.alignEnd : styles.alignStart]}>
      <View style={styles.pilotBadge}>
        <CustomText text="pilotVersion" customStyle={styles.pilotText} />
      </View>
      <View style={[isRTL ? styles.rowReverse : styles.row]}>
        <CustomText
          text="hello"
          customStyle={[styles.name, isRTL ? styles.textRight : styles.textLeft]}
        />

        <CustomText
          text={isRTL ? ' ' : ', '}
          customStyle={[styles.name, isRTL ? styles.textRight : styles.textLeft]}
        />

        <CustomText
          text={matcherName}
          customStyle={[styles.name, isRTL ? styles.textRight : styles.textLeft]}
        />

        {isRTL && (
          <CustomText
            text=","
            customStyle={[styles.name, isRTL ? styles.textRight : styles.textLeft]}
          />
        )}
      </View>

      <CustomText
        text="mainHeroSubtitle"
        customStyle={[
          styles.heroSubTitle,
          isRTL ? styles.textRight : styles.textLeft,
        ]}
      />
    </View>

    <StatsRow
      isRTL={isRTL}
      stats={[
        {
          value: hasLoadedProfiles ? String(activeCardsCount) : '...',
          label: 'cardsCount',
        },
        {
          value: hasLoadedProfiles ? String(addedThisWeekCount) : '...',
          label: 'newCards',
        },
        {
          value: hasLoadedProfiles ? String(engagedThroughAppCount) : '...',
          label: 'engagedThroughApp',
        },
        {
          value: hasLoadedProfiles ? String(marriedThroughAppCount) : '...',
          label: 'marriedThroughApp',
        },
      ]}
    />
  </WhiteCard>
);

export default MainScreenHero;
