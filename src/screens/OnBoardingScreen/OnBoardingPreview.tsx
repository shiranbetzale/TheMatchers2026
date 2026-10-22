import React from 'react';
import {View, Image} from 'react-native';

import CustomText from '../../components/CustomText/CustomText';
import {styles} from './OnBoardingScreen.style';

type OnBoardingPreviewProps = {
  type: 'profile' | 'preferences' | 'matches' | 'calendar' | 'ring';
};

const OnBoardingPreview = ({type}: OnBoardingPreviewProps) => {
  if (type === 'profile') {
    return (
      <View style={styles.previewCard}>
        <View style={styles.previewHeader}>
          <View style={styles.avatar}>
            <CustomText text="ש" customStyle={styles.avatarText} />
          </View>
          <View style={styles.previewTitleBlock}>
            <CustomText text="onboardDemoName" customStyle={styles.previewName} />
            <CustomText text="onboardDemoMeta" customStyle={styles.previewMeta} />
          </View>
        </View>
        <View style={styles.infoGrid}>
          {['onboardDemoCity', 'onboardDemoHeight', 'onboardDemoOccupation'].map(
            item => (
              <View key={item} style={styles.infoChip}>
                <CustomText text={item} customStyle={styles.infoChipText} />
              </View>
            ),
          )}
        </View>
        <View style={styles.profileLine} />
        <View style={[styles.profileLine, styles.profileLineShort]} />
      </View>
    );
  }

  if (type === 'preferences') {
    return (
      <View style={styles.previewCard}>
        {[
          ['onboardPreferenceAge', 'onboardPreferenceAgeValue'],
          ['onboardPreferenceHeight', 'onboardPreferenceHeightValue'],
          ['onboardPreferenceWorldview', 'onboardPreferenceWorldviewValue'],
        ].map(([label, value]) => (
          <View key={label} style={styles.preferenceRow}>
            <CustomText text={label} customStyle={styles.preferenceLabel} />
            <CustomText text={value} customStyle={styles.preferenceValue} />
          </View>
        ))}
      </View>
    );
  }

  if (type === 'matches') {
    return (
      <View style={styles.previewCard}>
        <View style={styles.matchScore}>
          <CustomText text="92%" customStyle={styles.matchScoreText} />
          <CustomText
            text="onboardMatchRecommended"
            customStyle={styles.matchScoreLabel}
          />
        </View>
        {['matchReasonAge', 'matchReasonHeight', 'matchReasonHashkafa'].map(
          item => (
            <View key={item} style={styles.reasonRow}>
              <View style={styles.reasonDot} />
              <CustomText text={item} customStyle={styles.reasonText} />
            </View>
          ),
        )}
      </View>
    );
  }

  if (type === 'ring') {
    return (
      <View style={styles.previewCard}>
        <View style={styles.ringPreviewStage}>
          <View style={styles.ringCard}>
            <CustomText text="onboardRingCardName" customStyle={styles.ringCardName} />
            <CustomText text="onboardRingCardMeta" customStyle={styles.ringCardMeta} />
          </View>

          <View style={styles.floatingRingButton}>
            <Image
              source={require('../../assets/images/logo.png')}
              style={styles.floatingRingLogo}
              resizeMode="contain"
            />
          </View>
        </View>

        <View style={styles.ringActions}>
          <View style={styles.ringActionPill}>
            <CustomText
              text="engagedStatusFemale"
              customStyle={styles.ringActionText}
            />
          </View>
          <View style={styles.ringActionPill}>
            <CustomText
              text="marriedStatusFemale"
              customStyle={styles.ringActionText}
            />
          </View>
        </View>

        <CustomText
          text="onboardRingPreviewNote"
          customStyle={styles.ringPreviewNote}
        />
      </View>
    );
  }

  return (
    <View style={styles.previewCard}>
      <View style={styles.calendarTop}>
        <CustomText text="onboardCalendarDay" customStyle={styles.calendarDay} />
        <CustomText text="onboardCalendarTime" customStyle={styles.calendarTime} />
      </View>
      <View style={styles.meetingCard}>
        <CustomText text="meetingManagement" customStyle={styles.meetingTitle} />
        <CustomText text="onboardCalendarPlace" customStyle={styles.meetingMeta} />
      </View>
      <View style={styles.statusPill}>
        <CustomText text="onboardCalendarStatus" customStyle={styles.statusPillText} />
      </View>
    </View>
  );
};

export default OnBoardingPreview;
