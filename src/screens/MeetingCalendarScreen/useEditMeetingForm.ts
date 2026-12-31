import {useState} from 'react';
import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import {useLanguage} from '../../utils/LanguageProvider';
import {useMessage} from '../../utils/MessageProvider';
import api from '../../services/api';
import {getMeetingErrorKey} from '../MatchCardsScreen/meetingErrorKey';
import {normalizeMeetingTime} from '../../utils/generalFunction';
import {formatMeetingDayTitle, isMeetingDateTimeInPast} from './MeetingCalendarScreen.helpers';

type UseEditMeetingFormArgs = {
  fetchMeetings: () => Promise<void>;
};

export const useEditMeetingForm = ({fetchMeetings}: UseEditMeetingFormArgs) => {
  const {language, t} = useLanguage();
  const {showMessage} = useMessage();
  const [editingMeeting, setEditingMeeting] = useState<MatchCardType | null>(
    null,
  );
  const [editMeetingDate, setEditMeetingDate] = useState('');
  const [editMeetingTime, setEditMeetingTime] = useState('');
  const [editMeetingLocation, setEditMeetingLocation] = useState('');
  const [isEditDateOpen, setIsEditDateOpen] = useState(false);

  const today = (() => {
    const nextToday = new Date();
    nextToday.setHours(0, 0, 0, 0);
    return nextToday;
  })();

  const editMeetingDateValue = editMeetingDate
    ? new Date(editMeetingDate)
    : new Date();
  const editMeetingDateText = editMeetingDate
    ? formatMeetingDayTitle(editMeetingDate, language, 'meetingDate')
    : t('meetingDate');
  const hasInvalidEditMeetingTime =
    Boolean(editMeetingTime) &&
    normalizeMeetingTime(editMeetingTime) !== editMeetingTime;
  const hasPastEditMeetingTime = isMeetingDateTimeInPast(
    editMeetingDate,
    editMeetingTime,
  );

  const closeEditMeeting = () => {
    setEditingMeeting(null);
    setEditMeetingDate('');
    setEditMeetingTime('');
    setEditMeetingLocation('');
    setIsEditDateOpen(false);
  };

  const saveEditMeeting = async () => {
    if (!editingMeeting?.profileId) {
      showMessage({type: 'error', message: t('errorGeneric')});
      return;
    }

    const normalizedMeetingTime = normalizeMeetingTime(editMeetingTime);

    if (!editMeetingDate) {
      showMessage({type: 'error', message: t('meetingDateRequired')});
      return;
    }

    if (!normalizedMeetingTime) {
      showMessage({type: 'error', message: t('meetingTimeRequired')});
      return;
    }

    if (isMeetingDateTimeInPast(editMeetingDate, normalizedMeetingTime)) {
      showMessage({type: 'error', message: t('meetingTimeInPast')});
      return;
    }

    if (!editMeetingLocation.trim()) {
      showMessage({type: 'error', message: t('meetingLocationRequired')});
      return;
    }

    try {
      await api.put(`/api/profiles/${editingMeeting.profileId}`, {
        meetingStatus: 'busy',
        meetingDate: editMeetingDate,
        meetingTime: normalizedMeetingTime,
        meetingLocation: editMeetingLocation.trim(),
        reschedule: true,
      });

      closeEditMeeting();
      await fetchMeetings();
    } catch (error) {
      console.warn('Failed to update meeting from calendar', error);
      showMessage({type: 'error', message: t(getMeetingErrorKey(error))});
    }
  };

  return {
    editingMeeting,
    editMeetingDate,
    editMeetingTime,
    setEditMeetingTime,
    editMeetingLocation,
    setEditMeetingLocation,
    isEditDateOpen,
    setIsEditDateOpen,
    setEditMeetingDate,
    today,
    editMeetingDateValue,
    editMeetingDateText,
    hasInvalidEditMeetingTime,
    hasPastEditMeetingTime,
    closeEditMeeting,
    saveEditMeeting,
  };
};
