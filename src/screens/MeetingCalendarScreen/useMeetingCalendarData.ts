import React, {useEffect, useMemo, useState} from 'react';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {StackNavigationProp} from '@react-navigation/stack';
import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import {RootStackParamList} from '../../components/MainStackNavigation/MainStackNavigation.type';
import {SessionUser, getSessionUser} from '../../services/session';
import {mapProfileToCard} from '../../utils/generalFunction';
import {useMessage} from '../../utils/MessageProvider';
import {useLanguage} from '../../utils/LanguageProvider';
import api from '../../services/api';
import {
  getMeetingDayKey,
  getMeetingPairKey,
  isMeetingThisWeek,
  isMeetingTomorrow,
} from './MeetingCalendarScreen.helpers';

export const useMeetingCalendarData = () => {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const {t} = useLanguage();
  const {showMessage} = useMessage();
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [meetings, setMeetings] = useState<MatchCardType[]>([]);
  const [hasLoadedMeetings, setHasLoadedMeetings] = useState(false);
  const canEditMeetings =
    sessionUser?.role === 'admin' || sessionUser?.role === 'matchmaker';

  useEffect(() => {
    getSessionUser()
      .then(setSessionUser)
      .catch(error => console.warn('Failed to load session user', error));
  }, []);

  const fetchMeetings = React.useCallback(async () => {
    setHasLoadedMeetings(false);

    try {
      const response = await api.get('/api/profiles');

      const profiles = Array.isArray(response.data?.profiles)
        ? response.data.profiles
        : [];
      setMeetings(profiles.map(mapProfileToCard));
    } catch (error) {
      console.warn('Failed to fetch meetings', error);
      setMeetings([]);
    } finally {
      setHasLoadedMeetings(true);
    }
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      fetchMeetings();
    }, [fetchMeetings]),
  );

  const scheduledMeetings = useMemo(
    () =>
      meetings
        .filter(meeting => meeting.meetingStatus === 'busy')
        .filter(meeting => {
          const partnerProfileId = String(
            meeting.partnerProfileId || '',
          ).trim();

          if (!partnerProfileId) {
            return true;
          }

          const partner = meetings.find(
            candidate => String(candidate.profileId || '') === partnerProfileId,
          );

          return (
            !partner ||
            String(partner.partnerProfileId || '') ===
              String(meeting.profileId || '')
          );
        })
        .filter(meeting => {
          const sessionPhone = sessionUser?.phone.replace(/\D/g, '') ?? '';
          const matcherPhone = meeting.matcherPhone.replace(/\D/g, '');
          const candidatePhone = meeting.phone.replace(/\D/g, '');

          if (!sessionPhone) {
            return false;
          }

          if (sessionUser?.role === 'matchmaker') {
            return (
              matcherPhone === sessionPhone ||
              meeting.assignedMatchmaker === sessionUser?.id ||
              meeting.collaborationMatchmaker === sessionUser?.id
            );
          }

          if (sessionUser?.role === 'admin') {
            return true;
          }

          return candidatePhone === sessionPhone;
        })
        .filter(
          (
            meeting,
          ): meeting is MatchCardType & {
            meetingDate: string;
          } => Boolean(meeting.meetingDate),
        )
        .filter(meeting => {
          const meetingDate = new Date(meeting.meetingDate);

          if (Number.isNaN(meetingDate.getTime())) {
            return false;
          }

          const today = new Date();
          today.setHours(0, 0, 0, 0);

          meetingDate.setHours(0, 0, 0, 0);

          return meetingDate >= today;
        })
        .filter(
          (meeting, index, filteredMeetings) =>
            filteredMeetings.findIndex(
              candidateMeeting =>
                getMeetingPairKey(candidateMeeting) ===
                getMeetingPairKey(meeting),
            ) === index,
        )
        .sort(
          (meetingA, meetingB) =>
            new Date(meetingA.meetingDate).getTime() -
            new Date(meetingB.meetingDate).getTime(),
        ),
    [meetings, sessionUser],
  );

  const tomorrowMeetingsCount = useMemo(
    () =>
      scheduledMeetings.filter(meeting => isMeetingTomorrow(meeting.meetingDate))
        .length,
    [scheduledMeetings],
  );

  const thisWeekMeetingsCount = useMemo(
    () =>
      scheduledMeetings.filter(meeting => isMeetingThisWeek(meeting.meetingDate))
        .length,
    [scheduledMeetings],
  );

  const meetingsByDate = useMemo(
    () =>
      scheduledMeetings.reduce<
        {
          dateKey: string;
          dateValue: string;
          meetings: typeof scheduledMeetings;
        }[]
      >((groups, meeting) => {
        const dateKey = getMeetingDayKey(meeting.meetingDate);
        const existingGroup = groups.find(group => group.dateKey === dateKey);

        if (existingGroup) {
          existingGroup.meetings.push(meeting);
          return groups;
        }

        groups.push({
          dateKey,
          dateValue: meeting.meetingDate,
          meetings: [meeting],
        });
        return groups;
      }, []),
    [scheduledMeetings],
  );

  const openEditMeeting = (meeting: MatchCardType) => {
    if (!canEditMeetings) {
      showMessage({type: 'error', message: t('errorProfileAccessDenied')});
      return;
    }

    navigation.navigate('MatchCardsScreen', {
      card: meeting,
      openMeetingModal: true,
      meetingEditToken: Date.now(),
    });
  };

  const openProfile = (profileId?: string) => {
    const normalizedProfileId = String(profileId || '').trim();
    const profile = meetings.find(
      meeting => String(meeting.profileId || '') === normalizedProfileId,
    );

    if (!profile) {
      showMessage({type: 'error', message: t('profileNotFoundForUpdate')});
      return;
    }

    navigation.navigate('MatchCardsScreen', {card: profile});
  };

  return {
    hasLoadedMeetings,
    scheduledMeetings,
    meetingsByDate,
    tomorrowMeetingsCount,
    thisWeekMeetingsCount,
    canEditMeetings,
    fetchMeetings,
    openEditMeeting,
    openProfile,
  };
};
