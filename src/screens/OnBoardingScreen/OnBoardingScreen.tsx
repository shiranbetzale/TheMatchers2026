import React, {useRef, useState} from 'react';
import CustomButton from '../../components/CustomButton/CustomButton';
import {View, FlatList, Dimensions} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useNavigation} from '@react-navigation/native';
import {StackNavigationProp} from '@react-navigation/stack';

import {RootStackParamList} from '../../components/MainStackNavigation/MainStackNavigation.type';
import {styles} from './OnBoardingScreen.style';
import {carousleData} from '../../data/carousleData';
import CustomText from '../../components/CustomText/CustomText';
import OnBoardingPreview from './OnBoardingPreview';

type NavigationProp = StackNavigationProp<RootStackParamList, 'OnBoarding'>;

const {width} = Dimensions.get('window');

const OnBoardingScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const flatListRef = useRef<FlatList<any>>(null);
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  const finishOnboarding = async () => {
    try {
      await AsyncStorage.setItem('hasSeenOnboarding', 'true');
    } catch (error) {
      console.warn('Failed to persist onboarding flag', error);
    }

    navigation.navigate('Login');
  };

  const handleNext = () => {
    if (currentIndex < carousleData.length - 1) {
      flatListRef.current?.scrollToIndex({
        index: currentIndex + 1,
        animated: true,
      });
    } else {
      finishOnboarding();
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      flatListRef.current?.scrollToIndex({
        index: currentIndex - 1,
        animated: true,
      });
    }
  };

  const handleSkip = () => {
    finishOnboarding();
  };

  const onViewableItemsChanged = useRef(
    ({viewableItems}: {viewableItems: any[]}) => {
      if (viewableItems.length > 0 && viewableItems[0].index !== null) {
        setCurrentIndex(viewableItems[0].index);
      }
    },
  ).current;

  return (
    <View style={styles.container}>
      <View style={styles.bgShapeOne} />
      <View style={styles.bgShapeTwo} />
      <FlatList
        ref={flatListRef}
        data={carousleData}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={item => String(item.id)}
        renderItem={({item}) => (
          <View style={[styles.slide, {width}]}>
            <View style={styles.slideCard}>
              <CustomText text={item.eyebrow} customStyle={styles.eyebrow} />
              <OnBoardingPreview type={item.previewType} />
              <CustomText text={item.title} customStyle={styles.title} />
              <CustomText text={item.subtitle} customStyle={styles.subtitle} />
            </View>
          </View>
        )}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{viewAreaCoveragePercentThreshold: 50}}
      />

      <View style={styles.dotsContainer}>
        {carousleData.map((slide, index) => (
          <View
            key={slide.id ?? index}
            style={[styles.dot, currentIndex === index && styles.activeDot]}
          />
        ))}
      </View>

      <View style={styles.buttonsRow}>
        {currentIndex > 0 && (
          <CustomButton
            variant="secondary"
            onPress={handlePrev}
            style={styles.prevButton}>
            <CustomText text="previous" customStyle={styles.prevButtonText} />
          </CustomButton>
        )}

        <CustomButton
          variant="ghost"
          onPress={handleSkip}
          style={styles.skipButton}>
          <CustomText text="skip" customStyle={styles.skipText} />
        </CustomButton>

        <CustomButton
          variant="primary"
          onPress={handleNext}
          style={styles.nextButton}>
          <CustomText
            text={currentIndex === carousleData.length - 1 ? 'start' : 'next'}
            customStyle={styles.nextButtonText}
          />
        </CustomButton>
      </View>
    </View>
  );
};

export default OnBoardingScreen;
