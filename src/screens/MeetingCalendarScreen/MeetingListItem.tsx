import React from 'react';
import {Text, View} from 'react-native';
import CustomButton, {
  BUTTON_ICON_SIZE,
} from '../../components/CustomButton/CustomButton';
import CustomText from '../../components/CustomText/CustomText';
import WhiteCard from '../../components/WhiteCard/WhiteCard';
import {MatchCardType} from '../../components/MatchCard/MatchCard.type';
import EditSvg from '../../assets/images/edit.svg';
import {useLanguage} from '../../utils/LanguageProvider';
import {styles} from './MeetingCalendarScreen.style';
import {isMeetingDateTimeInPast} from './MeetingCalendarScreen.helpers';

type MeetingListItemProps = {
  meeting: MatchCardType & {meetingDate: string};
  onEdit: (meeting: MatchCardType) => void;
  onOpenProfile: (profileId?: string) => void;
};

const MeetingListItem = ({meeting, onEdit, onOpenProfile}: MeetingListItemProps) => {
  const {t, isRTL} = useLanguage();
  const hasMet =
    meeting.met || isMeetingDateTimeInPast(meeting.meetingDate, meeting.meetingTime);

  return (
    <WhiteCard
      key={`${meeting.profileId}_${meeting.meetingDate}`}
      customStyle={styles.meetingCard}>
      <View
        style={[
          styles.meetingTopRow,
          isRTL ? styles.meetingTopRowRtl : styles.meetingTopRowLtr,
        ]}>
        <CustomButton
          accessibilityLabel={t('editMeeting')}
          customStyle={styles.editMeetingButton}
          icon={<EditSvg width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />}
          onPress={() => onEdit(meeting)}
        />

        <View style={styles.meetingMain}>
          <View
            style={[
              styles.meetingNamesRow,
              isRTL ? styles.meetingNamesRowRtl : styles.meetingNamesRowLtr,
            ]}>
            <CustomButton
              unstyled
              accessibilityLabel={meeting.name}
              onPress={() => onOpenProfile(meeting.profileId)}>
              <CustomText text={meeting.name} customStyle={styles.meetingNameLink} />
            </CustomButton>

            {meeting.partnerName ? (
              <>
                <CustomText
                  text={isRTL ? 'ו' : 'and'}
                  customStyle={styles.meetingNameSeparator}
                />
                {meeting.partnerProfileId ? (
                  <CustomButton
                    unstyled
                    accessibilityLabel={meeting.partnerName}
                    onPress={() => onOpenProfile(meeting.partnerProfileId)}>
                    <CustomText
                      text={meeting.partnerName}
                      customStyle={styles.meetingNameLink}
                    />
                  </CustomButton>
                ) : (
                  <CustomText
                    text={meeting.partnerName}
                    customStyle={styles.meetingName}
                  />
                )}
              </>
            ) : null}
          </View>
          <View style={styles.detailRow}>
            <CustomText text="meetingLocation" customStyle={styles.detailLabel} />
            <CustomText text=": " customStyle={styles.detailLabel} />
            <CustomText
              text={meeting.meetingLocation || 'notSet'}
              customStyle={styles.detailValue}
            />
          </View>
        </View>
        <View style={styles.timeBadge}>
          <CustomText text="meetingTime" customStyle={styles.timeLabel} />
          <Text style={styles.timeText}>{meeting.meetingTime || t('notSet')}</Text>
          <View
            style={[
              styles.meetingStatusBadge,
              hasMet ? styles.meetingStatusMet : styles.meetingStatusPending,
            ]}>
            <CustomText
              text={hasMet ? 'meetingMet' : 'meetingNotMetYet'}
              customStyle={[
                styles.meetingStatusText,
                hasMet
                  ? styles.meetingStatusMetText
                  : styles.meetingStatusPendingText,
              ]}
            />
          </View>
        </View>
      </View>
    </WhiteCard>
  );
};

export default MeetingListItem;
