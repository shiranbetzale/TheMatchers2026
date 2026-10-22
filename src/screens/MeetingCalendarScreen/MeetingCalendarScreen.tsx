import React from 'react';
import {View} from 'react-native';
import CustomText from '../../components/CustomText/CustomText';
import WhiteCard from '../../components/WhiteCard/WhiteCard';
import StatsRow from '../../components/StatsRow/StatsRow';
import HomeScreen from '../HomeScreen/HomeScreen';
import {styles} from './MeetingCalendarScreen.style';
import {useLanguage} from '../../utils/LanguageProvider';
import {useMeetingCalendarData} from './useMeetingCalendarData';
import {useEditMeetingForm} from './useEditMeetingForm';
import {formatMeetingDayTitle} from './MeetingCalendarScreen.helpers';
import MeetingListItem from './MeetingListItem';
import EditMeetingModal from './EditMeetingModal';

const MeetingCalendarScreen = () => {
  const {language, isRTL} = useLanguage();
  const {
    hasLoadedMeetings,
    scheduledMeetings,
    meetingsByDate,
    tomorrowMeetingsCount,
    thisWeekMeetingsCount,
    fetchMeetings,
    openEditMeeting,
    openProfile,
  } = useMeetingCalendarData();

  const editMeetingForm = useEditMeetingForm({fetchMeetings});

  return (
    <HomeScreen>
      <View style={styles.container}>
        <WhiteCard customStyle={styles.headerCard}>
          <View style={styles.headerTextBlock}>
            <CustomText text="matchmakerCalendar" customStyle={styles.title} />
            <CustomText
              text="meetingCalendarSubtitle"
              customStyle={styles.subtitle}
            />
          </View>

          <StatsRow
            isRTL={isRTL}
            stats={[
              {value: `${scheduledMeetings.length}`, label: 'meetingsInCalendar'},
              {value: `${tomorrowMeetingsCount}`, label: 'meetingsTomorrow'},
              {value: `${thisWeekMeetingsCount}`, label: 'meetingsThisWeek'},
            ]}
          />
        </WhiteCard>

        {!hasLoadedMeetings ? null : meetingsByDate.length ? (
          meetingsByDate.map(group => (
            <View key={group.dateKey} style={styles.dayGroup}>
              <CustomText
                text={formatMeetingDayTitle(
                  group.dateValue,
                  language,
                  'notSet',
                )}
                customStyle={styles.dayTitle}
              />
              {group.meetings.map(meeting => (
                <MeetingListItem
                  key={`${meeting.profileId}_${meeting.meetingDate}`}
                  meeting={meeting}
                  onEdit={openEditMeeting}
                  onOpenProfile={openProfile}
                />
              ))}
            </View>
          ))
        ) : (
          <WhiteCard customStyle={styles.emptyCard}>
            <CustomText
              text="noMeetingsInCalendar"
              customStyle={styles.emptyTitle}
            />
            <CustomText
              text="meetingCalendarEmptyText"
              customStyle={styles.emptyText}
            />
          </WhiteCard>
        )}
      </View>

      <EditMeetingModal editMeetingForm={editMeetingForm} />
    </HomeScreen>
  );
};

export default MeetingCalendarScreen;
