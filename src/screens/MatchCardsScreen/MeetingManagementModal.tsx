import React from 'react';
import {ScrollView, View} from 'react-native';
import DatePicker from 'react-native-date-picker';
import CustomButton from '../../components/CustomButton/CustomButton';
import CustomModal from '../../components/CustomModal/CustomModal';
import CloseIcon from '../../components/CloseIcon/CloseIcon';
import CustomText from '../../components/CustomText/CustomText';
import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import {useLanguage} from '../../utils/LanguageProvider';
import {Option} from '../../utils/FormFields.type';

import {styles} from './MatchCardsScreen.style';
import {SelectOptionWithValue} from './MatchCardsScreen.type';
import {useMeetingForm} from './useMeetingForm';
import MeetingStatusToggle from './MeetingStatusToggle';
import MeetingScheduleFields from './MeetingScheduleFields';
import MeetingPartnerFields from './MeetingPartnerFields';

type MeetingManagementModalProps = {
  visible: boolean;
  onClose: () => void;
  currentCard: MatchCardType;
  setCurrentCard: React.Dispatch<React.SetStateAction<MatchCardType>>;
  canManageMeetings: boolean;
  matchmakerOptions: SelectOptionWithValue[];
  partnerOptions: Option[];
  partnerByName: Record<string, string>;
  partnerMatchmakerById: Record<string, string>;
  allProfiles: any[];
  buildPartnerOptions: (
    profiles: any[],
    selectedMatchmakerId?: string,
  ) => void;
  meetingTrackingPartnerId: string;
  isEditingMeeting?: boolean;
};

const MeetingManagementModal = ({
  visible,
  onClose,
  currentCard,
  setCurrentCard,
  canManageMeetings,
  matchmakerOptions,
  partnerOptions,
  partnerByName,
  partnerMatchmakerById,
  allProfiles,
  buildPartnerOptions,
  meetingTrackingPartnerId,
  isEditingMeeting = false,
}: MeetingManagementModalProps) => {
  const {isRTL} = useLanguage();
  const {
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
  } = useMeetingForm({
    isEditingMeeting,
    currentCard,
    setCurrentCard,
    canManageMeetings,
    meetingTrackingPartnerId,
    onClose,
  });

  const selectedPartnerLabel =
    partnerOptions.find(
      option =>
        String((option as SelectOptionWithValue).value || '') ===
        String(currentCard.partnerProfileId || ''),
    )?.label ||
    allProfiles
      .map(profile => ({
        id: String(profile._id || profile.id || ''),
        name: String(profile.fullName || profile.name || '').trim(),
      }))
      .find(
        profile => profile.id === String(currentCard.partnerProfileId || ''),
      )?.name ||
    currentCard.partnerName ||
    '';

  const handleSelectMatchmaker = (option?: Option) => {
    const selectedOption = option as SelectOptionWithValue | undefined;
    const selectedMatchmakerId = selectedOption?.value || '';

    setCurrentCard(card => ({
      ...card,
      collaborationMatchmaker: selectedMatchmakerId,
      partnerName: '',
      partnerProfileId: undefined,
    }));

    buildPartnerOptions(allProfiles, selectedMatchmakerId);
  };

  const handleSelectPartner = (option?: Option) => {
    const selectedOption = option as SelectOptionWithValue | undefined;
    const partnerProfileId =
      selectedOption?.value ||
      (option?.label ? partnerByName[option.label] || '' : '');
    const collaborationMatchmaker = partnerProfileId
      ? partnerMatchmakerById[partnerProfileId] || ''
      : '';

    setCurrentCard(card => ({
      ...card,
      // The stored name, without the details added to tell namesakes apart.
      partnerName:
        allProfiles.find(
          profile =>
            String(profile._id || profile.id || '') === partnerProfileId,
        )?.fullName ||
        option?.label ||
        '',
      partnerProfileId: partnerProfileId || undefined,
      collaborationMatchmaker:
        collaborationMatchmaker || card.collaborationMatchmaker,
    }));

    if (collaborationMatchmaker) {
      buildPartnerOptions(allProfiles, collaborationMatchmaker);
    }
  };

  return (
    <CustomModal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={handleClose}>
      <View style={styles.modalOverlay}>
        <ScrollView
          style={styles.meetingModalScroll}
          contentContainerStyle={styles.meetingModalScrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.meetingModal}>
            <View
              style={[
                styles.modalHeader,
                isRTL ? styles.rowReverse : styles.row,
              ]}>
              <CustomText
                text="meetingManagement"
                customStyle={[
                  styles.modalTitle,
                  isRTL ? styles.textRight : styles.textLeft,
                ]}
              />
              <CustomButton
                variant="icon"
                style={styles.modalCloseButton}
                onPress={handleClose}>
                <CloseIcon />
              </CustomButton>
            </View>

            <MeetingStatusToggle
              isRTL={isRTL}
              meetingStatus={currentCard.meetingStatus}
              onSelect={updateCurrentMeetingStatus}
            />

            {hasPastMeetingDateTime && (
              <View style={styles.overdueMeetingBanner}>
                <CustomText
                  text="meetingOverdueBanner"
                  customStyle={[
                    styles.overdueMeetingBannerText,
                    isRTL ? styles.textRight : styles.textLeft,
                  ]}
                />
              </View>
            )}

            {isMeetingBusy ? (
              <>
                <MeetingScheduleFields
                  isRTL={isRTL}
                  t={t}
                  currentMeetingDateText={currentMeetingDateText}
                  onOpenDatePicker={() => setIsMeetingDateOpen(true)}
                  hasInvalidMeetingTime={hasInvalidMeetingTime}
                  hasPastMeetingDateTime={hasPastMeetingDateTime}
                  currentMeetingTimeText={currentMeetingTimeText}
                  onOpenTimePicker={openMeetingTimePicker}
                  isMeetingTimeOpen={isMeetingTimeOpen}
                  timePickerValue={timePickerValue}
                  selectedHour={selectedHour}
                  selectedMinute={selectedMinute}
                  onAdjustTime={updateTimePickerValue}
                  onConfirmTime={saveMeetingTime}
                />
                <MeetingPartnerFields
                  isRTL={isRTL}
                  t={t}
                  meetingLocation={currentCard.meetingLocation ?? ''}
                  onChangeLocation={value =>
                    updateCurrentMeetingField('meetingLocation', value)
                  }
                  matchmakerOptions={matchmakerOptions}
                  selectedMatchmakerLabel={
                    matchmakerOptions.find(
                      option =>
                        option.value === currentCard.collaborationMatchmaker,
                    )?.label || ''
                  }
                  onSelectMatchmaker={handleSelectMatchmaker}
                  partnerOptions={partnerOptions}
                  selectedPartnerLabel={selectedPartnerLabel}
                  onSelectPartner={handleSelectPartner}
                />
              </>
            ) : (
              <View style={styles.availableMessage}>
                <CustomText
                  text="meetingAvailableMessage"
                  customStyle={[
                    styles.availableMessageText,
                    isRTL ? styles.textRight : styles.textLeft,
                  ]}
                />
              </View>
            )}
            <View
              style={[
                styles.modalActions,
                isRTL ? styles.rowReverse : styles.row,
              ]}>
              <CustomButton
                variant="secondary"
                text="cancel"
                customStyle={styles.modalCancelButton}
                customTextStyle={styles.modalCancelText}
                onPress={handleClose}
              />
              <CustomButton
                text="save"
                customStyle={styles.modalSaveButton}
                customTextStyle={styles.modalSaveText}
                onPress={async () => {
                  const didSave = await saveMeetingToServer();

                  if (!didSave) {
                    return;
                  }

                  handleClose();
                  showMessage({
                    type: 'success',
                    message: t('meetingSavedSuccess'),
                  });
                }}
                isDisabled={
                  isMeetingBusy &&
                  (hasInvalidMeetingTime || hasPastMeetingDateTime)
                }
              />
            </View>
            <DatePicker
              modal
              open={isMeetingDateOpen}
              date={currentMeetingDate || new Date()}
              minimumDate={today}
              mode="date"
              onConfirm={date => {
                setIsMeetingDateOpen(false);
                updateCurrentMeetingDate(date);
              }}
              onCancel={() => setIsMeetingDateOpen(false)}
            />
          </View>
        </ScrollView>
      </View>
    </CustomModal>
  );
};

export default MeetingManagementModal;
