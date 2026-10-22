import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import GeneralStyle from '../../../utils/GeneralStyle';
import {CardBorderStyle} from '../../../utils/SharedStyles';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';

export default StyleSheet.create({
  calendarTop: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  calendarDay: {
    ...FontsStyle.subTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.heading,
  },
  calendarTime: {
    ...FontsStyle.menuTitle,
    color: Colors.goldDark,
    fontSize: FontSize.display,
  },
  meetingCard: {
    ...CardBorderStyle,
    gap: GeneralStyle.spacing.xs,
    padding: GeneralStyle.spacing.md,
    backgroundColor: Colors.white,
  },
  meetingTitle: {
    ...FontsStyle.menuTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.section,
    textAlign: 'right',
  },
  meetingMeta: {
    ...FontsStyle.text,
    color: Colors.slate,
    textAlign: 'right',
  },
  statusPill: {
    alignSelf: 'flex-end',
    paddingHorizontal: GeneralStyle.spacing.md,
    paddingVertical: GeneralStyle.spacing.xs,
    borderRadius: GeneralStyle.radius.sm,
    backgroundColor: Colors.successSoft,
  },
  statusPillText: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    fontSize: FontSize.caption,
  },
});
