import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';

export default StyleSheet.create({
  meetingCard: {
    gap: GeneralStyle.spacing.sm,
  },
  meetingTopRow: {
    alignItems: 'flex-start',
    gap: GeneralStyle.spacing.sm,
  },
  meetingTopRowRtl: {
    flexDirection: 'row',
  },
  meetingTopRowLtr: {
    flexDirection: 'row-reverse',
  },
  editMeetingButton: {
    width: GeneralStyle.size.iconLarge,
    height: GeneralStyle.size.iconLarge,
    borderRadius: GeneralStyle.radius.sm,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    backgroundColor: Colors.white,
  },
  meetingMain: {
    flex: 1,
    gap: 2,
  },
  timeBadge: {
    minWidth: 125,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: GeneralStyle.spacing.sm,
    paddingVertical: GeneralStyle.spacing.xs,
    borderRadius: GeneralStyle.radius.sm,
    backgroundColor: Colors.navyDeep,
    borderWidth: 1,
    borderColor: Colors.premiumLine,
  },
  timeLabel: {
    ...FontsStyle.subTitle,
    color: Colors.ivory,
    fontSize: FontSize.caption,
    textAlign: 'center',
    marginBottom: 2,
  },
  timeText: {
    ...FontsStyle.textDecoration,
    color: Colors.white,
    fontSize: FontSize.large,
    textAlign: 'center',
    writingDirection: 'ltr',
  },
  meetingName: {
    ...FontsStyle.subTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.large,
    textAlign: 'right',
  },
  meetingNamesRow: {
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: GeneralStyle.spacing.xs,
  },
  meetingNamesRowRtl: {
    flexDirection: 'row-reverse',
  },
  meetingNamesRowLtr: {
    flexDirection: 'row',
  },
  meetingNameLink: {
    ...FontsStyle.textDecoration,
    color: Colors.info,
    fontSize: FontSize.large,
    textDecorationLine: 'underline',
  },
  meetingNameSeparator: {
    ...FontsStyle.text,
    color: Colors.slate,
    fontSize: FontSize.large,
  },
  meetingDate: {
    ...FontsStyle.text,
    color: Colors.slate,
    textAlign: 'right',
  },
});
