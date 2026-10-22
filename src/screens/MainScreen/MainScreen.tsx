import React from 'react';
import {View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {StackNavigationProp} from '@react-navigation/stack';

import CustomButton from '../../components/CustomButton/CustomButton';
import CustomText from '../../components/CustomText/CustomText';
import MatchCard from '../../components/MatchCard/MatchCard';
import HomeScreen from '../HomeScreen/HomeScreen';

import {RootStackParamList} from '../../components/MainStackNavigation/MainStackNavigation.type';
import {styles} from './MainScreen.style';
import {useLanguage} from '../../utils/LanguageProvider';
import {useMainScreenData} from './useMainScreenData';
import MainScreenHero from './MainScreenHero';
import MainScreenActions from './MainScreenActions';

const MainScreen = () => {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const {isRTL} = useLanguage();

  const {
    matcherName,
    hasLoadedProfiles,
    shouldShowMyCards,
    activeCards,
    lastCardsArray,
    engagedThroughAppCount,
    marriedThroughAppCount,
    addedThisWeekCount,
  } = useMainScreenData();

  return (
    <HomeScreen>
      <View style={styles.container}>
        <MainScreenHero
          isRTL={isRTL}
          matcherName={matcherName}
          hasLoadedProfiles={hasLoadedProfiles}
          activeCardsCount={activeCards.length}
          addedThisWeekCount={addedThisWeekCount}
          engagedThroughAppCount={engagedThroughAppCount}
          marriedThroughAppCount={marriedThroughAppCount}
        />

        <View
          style={[
            styles.sectionHeader,
            isRTL ? styles.alignEnd : styles.alignStart,
          ]}>
          <CustomText text="lastCards" customStyle={styles.sectionTitle} />
        </View>

        {!hasLoadedProfiles ? null : lastCardsArray.length === 0 ? (
          <CustomText
            text="noCardsYet"
            customStyle={[
              styles.heroSubTitle,
              isRTL ? styles.textRight : styles.textLeft,
            ]}
          />
        ) : (
          lastCardsArray.map((item, index) => (
            <CustomButton
              unstyled
              key={item.profileId || item.phone || String(index)}
              onPress={() =>
                navigation.navigate('MatchCardsScreen', {card: item})
              }
              customStyle={styles.matchCard}>
              <MatchCard {...item} isSlide={false} isShowMeetingInfo={false} />
            </CustomButton>
          ))
        )}

        <View style={styles.primaryActions}>
          <CustomButton
            customStyle={styles.primaryButton}
            customTextStyle={styles.primaryButtonText}
            text="allCards"
            onPress={() => navigation.navigate('AllCardsScreen')}
          />

          {shouldShowMyCards && (
            <CustomButton
              variant="secondary"
              customStyle={styles.secondaryFullButton}
              customTextStyle={styles.secondaryButtonText}
              text="matchmakerCards"
              onPress={() =>
                navigation.navigate('AllCardsScreen', {onlyMine: true})
              }
            />
          )}
        </View>
      </View>

      <MainScreenActions isRTL={isRTL} />
    </HomeScreen>
  );
};

export default MainScreen;
