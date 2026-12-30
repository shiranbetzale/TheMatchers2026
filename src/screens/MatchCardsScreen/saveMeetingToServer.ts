import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import api from '../../services/api';
import {normalizeMeetingTime} from '../../utils/generalFunction';
import {isMeetingDateTimeInPast} from './MatchCardsScreen.helpers';

type ShowMessage = (payload: {type: 'error' | 'success'; message: string}) => void;
type Translate = (key: string) => string;

export const saveMeetingToServer = async (
  currentCard: MatchCardType,
  meetingTrackingPartnerId: string,
  showMessage: ShowMessage,
  t: Translate,
  options: {reschedule?: boolean} = {},
): Promise<boolean> => {
  try {
    let profileId = currentCard.profileId;

    if (!profileId && currentCard.phone) {
      const response = await api.get('/api/profiles');
      const profiles = Array.isArray(response.data?.profiles)
        ? response.data.profiles
        : [];

      const matched = profiles.find(
        (item: any) =>
          String(item.phone || '').replace(/\D/g, '') ===
          String(currentCard.phone || '').replace(/\D/g, ''),
      );

      profileId = String(matched?._id || matched?.id || '');
    }

    if (!profileId) {
      showMessage({type: 'error', message: t('errorGeneric')});
      return false;
    }

    const normalizedMeetingTime = normalizeMeetingTime(currentCard.meetingTime);

    if (currentCard.meetingStatus === 'busy') {
      if (!currentCard.meetingDate) {
        showMessage({type: 'error', message: t('meetingDateRequired')});
        return false;
      }

      if (!normalizedMeetingTime) {
        showMessage({type: 'error', message: t('meetingTimeRequired')});
        return false;
      }

      if (
        isMeetingDateTimeInPast(currentCard.meetingDate, normalizedMeetingTime)
      ) {
        showMessage({type: 'error', message: t('meetingTimeInPast')});
        return false;
      }

      if (!currentCard.meetingLocation?.trim()) {
        showMessage({type: 'error', message: t('meetingLocationRequired')});
        return false;
      }

      if (!currentCard.partnerName?.trim()) {
        showMessage({type: 'error', message: t('partnerRequired')});
        return false;
      }
    }

    await api.put(`/api/profiles/${profileId}`, {
      reschedule: options.reschedule === true,
      meetingStatus: currentCard.meetingStatus || 'available',
      meetingDate:
        currentCard.meetingStatus === 'busy' ? currentCard.meetingDate : '',
      meetingTime:
        currentCard.meetingStatus === 'busy' ? normalizedMeetingTime : '',
      meetingLocation:
        currentCard.meetingStatus === 'busy'
          ? currentCard.meetingLocation?.trim()
          : '',
      collaborationMatchmaker:
        currentCard.meetingStatus === 'busy'
          ? currentCard.collaborationMatchmaker || ''
          : '',
      partnerName:
        currentCard.meetingStatus === 'busy'
          ? currentCard.partnerName?.trim()
          : '',
      partnerProfileId:
        currentCard.meetingStatus === 'busy'
          ? currentCard.partnerProfileId || ''
          : '',
    });

    const trackedPartnerId =
      String(currentCard.partnerProfileId || '') || meetingTrackingPartnerId;

    if (trackedPartnerId) {
      void api
        .put(
          '/api/matches/tracking',
          {
            candidateId: profileId,
            reschedule: options.reschedule === true,
            matchWithId: trackedPartnerId,
            meetingStatus: currentCard.meetingStatus || 'available',
            meetingDate:
              currentCard.meetingStatus === 'busy'
                ? currentCard.meetingDate
                : '',
            meetingTime:
              currentCard.meetingStatus === 'busy'
                ? normalizedMeetingTime
                : '',
            meetingLocation:
              currentCard.meetingStatus === 'busy'
                ? currentCard.meetingLocation?.trim()
                : '',
          },
          {skipLoader: true},
        )
        .catch(trackingError => {
          console.warn(
            'Meeting saved, but pair tracking update failed',
            trackingError,
          );
        });
    }

    return true;
  } catch (error) {
    console.warn('Failed to save meeting', error);
    const status = (error as any)?.response?.status;
    const messageKey =
      status === 403
        ? 'errorProfileAccessDenied'
        : status === 404
          ? 'profileNotFoundForUpdate'
          : status === 409
            ? 'activeMeetingExists'
            : 'errorServer';

    showMessage({type: 'error', message: t(messageKey)});
    return false;
  }
};
