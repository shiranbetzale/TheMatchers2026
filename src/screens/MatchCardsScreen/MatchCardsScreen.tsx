import React, {useEffect, useState} from 'react';
import {View} from 'react-native';
import {
  RouteProp,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import {StackNavigationProp} from '@react-navigation/stack';

import CurrentCard from '../../components/CurrentCard/CurrentCard';
import CustomButton from '../../components/CustomButton/CustomButton';
import CustomText from '../../components/CustomText/CustomText';
import MatchCard from '../../components/MatchCard/MatchCard';
import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import HomeScreen from '../HomeScreen/HomeScreen';
import {RootStackParamList} from '../../components/MainStackNavigation/MainStackNavigation.type';
import {UserRole, getSessionRole, getSessionUser} from '../../services/session';
import {useLanguage} from '../../utils/LanguageProvider';
import {useMessage} from '../../utils/MessageProvider';
import api from '../../services/api';

import {styles} from './MatchCardsScreen.style';
import {mapProfileToCard} from '../../utils/generalFunction';
import MeetingManagementModal from './MeetingManagementModal';
import {DEFAULT_CURRENT_CARD} from './MatchCardsScreen.helpers';
import {MIN_VISIBLE_MATCH_SCORE} from '../../utils/matchScoring';
import {useMatchesData} from './useMatchesData';

type NavigationProp = StackNavigationProp<RootStackParamList>;
type MatchCardsRouteProp = RouteProp<RootStackParamList, 'MatchCardsScreen'>;

const MatchCardsScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<MatchCardsRouteProp>();
  const {isRTL, t} = useLanguage();
  const {showMessage} = useMessage();
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [currentUserId, setCurrentUserId] = useState('');
  const [isMeetingModalOpen, setIsMeetingModalOpen] = useState(false);
  // Whether the card already had a meeting when the form was opened. Saving
  // such a meeting is an explicit reschedule.
  const [isEditingMeeting, setIsEditingMeeting] = useState(false);
  const canManageMeetings = userRole === 'matchmaker' || userRole === 'admin';

  useEffect(() => {
    getSessionRole()
      .then(setUserRole)
      .catch(error => console.warn('Failed to load session role', error));
    getSessionUser()
      .then(sessionUser => {
        setCurrentUserId(sessionUser?.id ?? '');
      })
      .catch(error => console.warn('Failed to load session user', error));
  }, []);

  const [currentCard, setCurrentCard] = useState<MatchCardType>(
    route.params?.card ?? DEFAULT_CURRENT_CARD,
  );
  const [meetingTrackingPartnerId, setMeetingTrackingPartnerId] = useState(
    String(route.params?.card?.partnerProfileId || ''),
  );

  const {
    matchArray,
    loadState,
    allProfiles,
    matchmakerOptions,
    partnerOptions,
    partnerByName,
    partnerMatchmakerById,
    matchmakerEmailById,
    buildPartnerOptions,
    markPairAsOffered,
  } = useMatchesData({currentCard, setCurrentCard});

  useEffect(() => {
    if (route.params?.card) {
      setCurrentCard(route.params.card);
    }
  }, [route.params?.card]);

  useEffect(() => {
    if (currentCard.partnerProfileId) {
      setMeetingTrackingPartnerId(String(currentCard.partnerProfileId));
    }
  }, [currentCard.partnerProfileId]);

  useEffect(() => {
    if (!route.params?.openMeetingModal || userRole === null) {
      return;
    }

    if (!canManageMeetings) {
      showMessage({type: 'error', message: t('errorProfileAccessDenied')});
      return;
    }

    setIsEditingMeeting(currentCard.meetingStatus === 'busy');
    setIsMeetingModalOpen(true);
  }, [
    canManageMeetings,
    route.params?.meetingEditToken,
    route.params?.openMeetingModal,
    showMessage,
    t,
    userRole,
  ]);

  const fetchCurrentCardDetails = React.useCallback(async () => {
    try {
      const profileId = currentCard.profileId;
      let profile: any;

      if (profileId) {
        try {
          const response = await api.get(`/api/profiles/${profileId}`);
          profile = response.data?.profile;
        } catch (error: any) {
          if (error?.response?.status !== 404) {
            throw error;
          }
        }
      }

      if (!profile && currentCard.phone) {
        const response = await api.get('/api/profiles');
        const profiles = Array.isArray(response.data?.profiles)
          ? response.data.profiles
          : [];

        profile = profiles.find(
          (item: any) =>
            String(item.phone || '').replace(/\D/g, '') ===
            String(currentCard.phone || '').replace(/\D/g, ''),
        );
      }

      if (profile) {
        setCurrentCard(prev => ({
          ...prev,
          ...mapProfileToCard(profile),
        }));
      }
    } catch (error) {
      console.warn('Failed to fetch current card details', error);
    }
  }, [currentCard.phone, currentCard.profileId]);

  useEffect(() => {
    fetchCurrentCardDetails();
  }, [fetchCurrentCardDetails]);

  return (
    <HomeScreen
      pinChildren={
        <View style={styles.pinContainer}>
          <View style={[styles.header, isRTL ? styles.rowReverse : styles.row]}>
            <View
              style={[
                styles.headerText,
                isRTL ? styles.alignEnd : styles.alignStart,
              ]}>
              <CustomText
                text="matchesBoard"
                customStyle={[
                  styles.title,
                  isRTL ? styles.textRight : styles.textLeft,
                ]}
              />
              <CustomText
                text="matchesBoardSubtitle"
                customStyle={[
                  styles.subtitle,
                  isRTL ? styles.textRight : styles.textLeft,
                ]}
              />
            </View>
            <View style={styles.countBadge}>
              <CustomText
                text={`${matchArray.length}`}
                customStyle={styles.countText}
              />
              <CustomText text="matchesCount" customStyle={styles.countLabel} />
            </View>
          </View>
        </View>
      }>
      <CurrentCard
        {...currentCard}
        isShowCardActions={true}
        isShowMeetingButton={canManageMeetings}
        onMeetingPress={() => {
          setIsEditingMeeting(currentCard.meetingStatus === 'busy');
          setIsMeetingModalOpen(true);
        }}
        isShowInfoButtons={false}
        currentUserRole={userRole || undefined}
        currentUserId={currentUserId}
      />
      <View
        style={[
          styles.sectionHeader,
          isRTL ? styles.alignEnd : styles.alignStart,
        ]}>
        <CustomText
          text="suggestedMatches"
          customStyle={[
            styles.sectionTitle,
            isRTL ? styles.textRight : styles.textLeft,
          ]}
        />
      </View>
      {matchArray.map((matchItem, index) => (
        <CustomButton
          unstyled
          key={matchItem.profileId || matchItem.phone || String(index)}
          activeOpacity={0.9}
          style={styles.card}
          onPress={() =>
            navigation.navigate('MatchCardsScreen', {
              card: matchItem,
            })
          }>
          <View
            style={[styles.aiScoreBar, isRTL ? styles.rowReverse : styles.row]}>
            <View style={styles.aiScoreBadge}>
              <CustomText
                text={
                  matchItem.aiMatchScore == null
                    ? '—'
                    : `${matchItem.aiMatchScore}%`
                }
                customStyle={styles.aiScoreValue}
              />
              <CustomText text="aiMatch" customStyle={styles.aiScoreLabel} />
            </View>

            <View
              style={[
                styles.aiReasons,
                isRTL ? styles.alignEnd : styles.alignStart,
              ]}>
              <CustomText
                text={
                  (matchItem.aiMatchScore ?? 0) >= MIN_VISIBLE_MATCH_SCORE
                    ? 'aiMatchRecommended'
                    : 'aiMatchPartial'
                }
                customStyle={[
                  styles.aiReasonsTitle,
                  isRTL ? styles.textRight : styles.textLeft,
                ]}
              />
              {matchItem.aiMatchReasons?.length ? (
                <CustomText
                  text={matchItem.aiMatchReasons.join(' • ')}
                  customStyle={[
                    styles.aiReasonsText,
                    isRTL ? styles.textRight : styles.textLeft,
                  ]}
                />
              ) : null}
            </View>
          </View>
          <MatchCard
            {...matchItem}
            matcherMail={
              matchItem.matcherMail ||
              matchmakerEmailById[String(matchItem.assignedMatchmaker || '')] ||
              ''
            }
            pairedCard={currentCard}
            isShowMoreInfo={false}
            isShowInfoButtons={true}
            isShowMeetingInfo={true}
            isImagePreviewEnabled={true}
            currentUserRole={userRole || undefined}
            currentUserId={currentUserId}
            onOfferSent={markPairAsOffered}
          />
        </CustomButton>
      ))}
      {loadState !== 'loading' && matchArray.length === 0 && (
        <View
          style={[
            styles.sectionHeader,
            isRTL ? styles.alignEnd : styles.alignStart,
          ]}>
          <CustomText
            text={loadState === 'error' ? 'matchesLoadError' : 'noMatchesCurrently'}
            customStyle={[
              styles.subtitle,
              isRTL ? styles.textRight : styles.textLeft,
            ]}
          />
        </View>
      )}
      <MeetingManagementModal
        visible={isMeetingModalOpen}
        onClose={() => setIsMeetingModalOpen(false)}
        currentCard={currentCard}
        setCurrentCard={setCurrentCard}
        canManageMeetings={canManageMeetings}
        matchmakerOptions={matchmakerOptions}
        partnerOptions={partnerOptions}
        partnerByName={partnerByName}
        partnerMatchmakerById={partnerMatchmakerById}
        allProfiles={allProfiles}
        buildPartnerOptions={buildPartnerOptions}
        meetingTrackingPartnerId={meetingTrackingPartnerId}
        isEditingMeeting={isEditingMeeting}
      />
    </HomeScreen>
  );
};

export default MatchCardsScreen;
