import React, {useState} from 'react';
import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import {useLanguage} from '../../utils/LanguageProvider';
import {useMessage} from '../../utils/MessageProvider';
import {formatTimePart, normalizeMeetingTime} from '../../utils/generalFunction';
import {isMeetingDateTimeInPast, isValidMeetingTime} from './MatchCardsScreen.helpers';
import {saveMeetingToServer as saveMeetingToServerRequest} from './saveMeetingToServer';

type MeetingStatus = NonNullable<MatchCardType['meetingStatus']>;

type UseMeetingFormArgs = {
  currentCard: MatchCardType;
  setCurrentCard: React.Dispatch<React.SetStateAction<MatchCardType>>;
  canManageMeetings: boolean;
  meetingTrackingPartnerId: string;
  onClose: () => void;
  isEditingMeeting?: boolean;
};

export const useMeetingForm = ({
  isEditingMeeting = false,
  currentCard,
  setCurrentCard,
  canManageMeetings,
  meetingTrackingPartnerId,
  onClose,
}: UseMeetingFormArgs) => {
  const {language, t} = useLanguage();
  const {showMessage} = useMessage();
  const [isMeetingDateOpen, setIsMeetingDateOpen] = useState(false);
  const [isMeetingTimeOpen, setIsMeetingTimeOpen] = useState(false);
  const [timePickerValue, setTimePickerValue] = useState('09:00');

  const isMeetingBusy = currentCard.meetingStatus === 'busy';
  const currentMeetingDate = currentCard.meetingDate
    ? new Date(currentCard.meetingDate)
    : undefined;
  const currentMeetingDateText =
    currentMeetingDate && !Number.isNaN(currentMeetingDate.getTime())
      ? currentMeetingDate.toLocaleDateString(
          language === 'he' ? 'he-IL' : 'en-US',
        )
      : 'meetingDate';
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const updateCurrentMeetingStatus = (meetingStatus: MeetingStatus) => {
    if (!canManageMeetings) {
      return;
    }

    setCurrentCard(card => {
      const shouldResetMeetingForm =
        meetingStatus === 'available' ||
        (meetingStatus === 'busy' && card.meetingStatus !== 'busy');

      return {
        ...card,
        meetingStatus,
        ...(shouldResetMeetingForm
          ? {
              meetingDate: undefined,
              meetingTime: undefined,
              meetingLocation: undefined,
              collaborationMatchmaker: undefined,
              partnerName: undefined,
              partnerProfileId: undefined,
            }
          : {}),
      };
    });
  };

  const updateCurrentMeetingDate = (meetingDate: Date) => {
    if (!canManageMeetings) {
      return;
    }

    setCurrentCard(card => ({
      ...card,
      meetingDate: meetingDate.toISOString(),
      meetingStatus: 'busy',
    }));
  };

  const updateCurrentMeetingField = (
    field: 'meetingTime' | 'meetingLocation',
    value: string,
  ) => {
    if (!canManageMeetings) {
      return;
    }

    setCurrentCard(card => ({...card, [field]: value}));
  };

  const hasInvalidMeetingTime =
    Boolean(currentCard.meetingTime) &&
    !isValidMeetingTime(currentCard.meetingTime);
  const hasPastMeetingDateTime =
    currentCard.meetingStatus === 'busy' &&
    isMeetingDateTimeInPast(currentCard.meetingDate, currentCard.meetingTime);
  const currentMeetingTimeText =
    normalizeMeetingTime(currentCard.meetingTime) ?? 'meetingTime';
  const [selectedHour, selectedMinute] = timePickerValue.split(':').map(Number);

  const openMeetingTimePicker = () => {
    setTimePickerValue(
      normalizeMeetingTime(currentCard.meetingTime) ?? '09:00',
    );
    setIsMeetingTimeOpen(true);
  };

  const updateTimePickerValue = (field: 'hour' | 'minute', step: number) => {
    setTimePickerValue(currentValue => {
      const [currentHour, currentMinute] = currentValue.split(':').map(Number);
      const nextHour =
        field === 'hour' ? (currentHour + step + 24) % 24 : currentHour;
      const nextMinute =
        field === 'minute' ? (currentMinute + step + 60) % 60 : currentMinute;

      return `${formatTimePart(nextHour)}:${formatTimePart(nextMinute)}`;
    });
  };

  const saveMeetingTime = () => {
    updateCurrentMeetingField('meetingTime', timePickerValue);
    setIsMeetingTimeOpen(false);
  };

  const handleClose = () => {
    setIsMeetingTimeOpen(false);
    onClose();
  };

  const saveMeetingToServer = () =>
    saveMeetingToServerRequest(
      currentCard,
      meetingTrackingPartnerId,
      showMessage,
      t,
      {reschedule: isEditingMeeting},
    );

  return {
    isMeetingDateOpen,
    setIsMeetingDateOpen,
    isMeetingTimeOpen,
    timePickerValue,
    isMeetingBusy,
    currentMeetingDate,
    currentMeetingDateText,
    today,
    hasInvalidMeetingTime,
    hasPastMeetingDateTime,
    currentMeetingTimeText,
    selectedHour,
    selectedMinute,
    updateCurrentMeetingStatus,
    updateCurrentMeetingDate,
    updateCurrentMeetingField,
    openMeetingTimePicker,
    updateTimePickerValue,
    saveMeetingTime,
    handleClose,
    saveMeetingToServer,
    showMessage,
    t,
  };
};
