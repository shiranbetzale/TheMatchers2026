import React from 'react';
import {ScrollView, Text, TextInput, View} from 'react-native';
import DatePicker from 'react-native-date-picker';
import Colors from '../../utils/Colors';
import CustomButton from '../../components/CustomButton/CustomButton';
import CustomModal from '../../components/CustomModal/CustomModal';
import CloseIcon from '../../components/CloseIcon/CloseIcon';
import CustomText from '../../components/CustomText/CustomText';
import {useLanguage} from '../../utils/LanguageProvider';
import {styles} from './MeetingCalendarScreen.style';
import {useEditMeetingForm} from './useEditMeetingForm';

type EditMeetingModalProps = {
  editMeetingForm: ReturnType<typeof useEditMeetingForm>;
};

const EditMeetingModal = ({editMeetingForm}: EditMeetingModalProps) => {
  const {t, isRTL} = useLanguage();
  const {
    editingMeeting,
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
  } = editMeetingForm;

  return (
    <CustomModal
      transparent
      animationType="fade"
      visible={Boolean(editingMeeting)}
      onRequestClose={closeEditMeeting}>
      <View style={styles.modalOverlay}>
        <ScrollView
          style={styles.modalScroll}
          contentContainerStyle={styles.modalScrollContent}
          keyboardShouldPersistTaps="handled">
          <View style={styles.editModal}>
            <View
              style={[
                styles.modalHeader,
                isRTL ? styles.modalHeaderRtl : styles.modalHeaderLtr,
              ]}>
              <CustomText text="meetingManagement" customStyle={styles.modalTitle} />
              <CustomButton
                variant="icon"
                style={styles.modalCloseButton}
                onPress={closeEditMeeting}>
                <CloseIcon />
              </CustomButton>
            </View>

            <View style={styles.modalField}>
              <CustomText
                text="meetingDate"
                customStyle={[
                  styles.modalFieldLabel,
                  isRTL ? styles.textRtl : styles.textLtr,
                ]}
              />
              <CustomButton
                unstyled
                activeOpacity={0.85}
                style={styles.modalInputBox}
                onPress={() => setIsEditDateOpen(true)}>
                <Text
                  style={[
                    styles.modalInputText,
                    isRTL ? styles.textRtl : styles.textLtr,
                  ]}>
                  {editMeetingDateText}
                </Text>
              </CustomButton>
            </View>

            <View style={styles.modalField}>
              <CustomText
                text="meetingTime"
                customStyle={[
                  styles.modalFieldLabel,
                  isRTL ? styles.textRtl : styles.textLtr,
                ]}
              />
              <TextInput
                value={editMeetingTime}
                onChangeText={setEditMeetingTime}
                style={[
                  styles.modalTextInput,
                  isRTL ? styles.textRtl : styles.textLtr,
                ]}
                placeholder="HH:mm"
                placeholderTextColor={Colors.placeholder}
                keyboardType="default"
              />
              {hasInvalidEditMeetingTime && (
                <CustomText
                  text="invalidMeetingTime"
                  customStyle={styles.validationText}
                />
              )}
              {hasPastEditMeetingTime && (
                <CustomText
                  text="meetingTimeInPast"
                  customStyle={styles.validationText}
                />
              )}
            </View>

            <View style={styles.modalField}>
              <CustomText
                text="meetingLocation"
                customStyle={[
                  styles.modalFieldLabel,
                  isRTL ? styles.textRtl : styles.textLtr,
                ]}
              />
              <TextInput
                value={editMeetingLocation}
                onChangeText={setEditMeetingLocation}
                style={[
                  styles.modalTextInput,
                  isRTL ? styles.textRtl : styles.textLtr,
                ]}
                placeholder={t('meetingLocation')}
                placeholderTextColor={Colors.placeholder}
              />
            </View>

            <View
              style={[
                styles.modalActions,
                isRTL ? styles.modalActionsRtl : styles.modalActionsLtr,
              ]}>
              <CustomButton
                text="save"
                customStyle={styles.saveButton}
                customTextStyle={styles.saveButtonText}
                onPress={saveEditMeeting}
                isDisabled={hasInvalidEditMeetingTime || hasPastEditMeetingTime}
              />
              <CustomButton
                variant="secondary"
                text="cancel"
                customStyle={styles.cancelButton}
                customTextStyle={styles.cancelButtonText}
                onPress={closeEditMeeting}
              />
            </View>

            <DatePicker
              modal
              open={isEditDateOpen}
              date={
                Number.isNaN(editMeetingDateValue.getTime())
                  ? new Date()
                  : editMeetingDateValue
              }
              minimumDate={today}
              mode="date"
              onConfirm={date => {
                setIsEditDateOpen(false);
                setEditMeetingDate(date.toISOString());
              }}
              onCancel={() => setIsEditDateOpen(false)}
            />
          </View>
        </ScrollView>
      </View>
    </CustomModal>
  );
};

export default EditMeetingModal;
