import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';

export default StyleSheet.create({
  detailText: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    textAlign: 'right',
  },
  detailLabel: {
    ...FontsStyle.subTitle,
    color: Colors.darkGreen,
    textAlign: 'right',
    fontSize: FontSize.body,
  },
  detailValue: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    textAlign: 'right',
    fontSize: FontSize.body,
  },
  detailRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  meetingStatusBadge: {
    alignSelf: 'center',
    marginTop: GeneralStyle.spacing.xs,
    paddingHorizontal: GeneralStyle.spacing.sm,
    paddingVertical: 4,
    borderWidth: 1,
    borderRadius: GeneralStyle.radius.sm,
  },
  meetingStatusMet: {
    borderColor: Colors.success,
    backgroundColor: Colors.successSoft,
  },
  meetingStatusPending: {
    borderColor: Colors.premiumLine,
    backgroundColor: Colors.goldWash,
  },
  meetingStatusText: {
    ...FontsStyle.textDecoration,
    fontSize: FontSize.caption,
  },
  meetingStatusMetText: {
    color: Colors.success,
  },
  meetingStatusPendingText: {
    color: Colors.goldDark,
  },
});
