import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';

export default StyleSheet.create({
  meetingPanel: {
    gap: GeneralStyle.spacing.sm,
    marginTop: GeneralStyle.spacing.sm,
    padding: GeneralStyle.spacing.sm,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.ivory,
  },
  fieldGroup: {
    gap: 5,
  },
  fieldLabel: {
    ...FontsStyle.subTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.small,
  },
  meetingStatusRow: {
    gap: GeneralStyle.spacing.xs,
  },
  statusButton: {
    flex: 1,
    minHeight: GeneralStyle.size.control,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: GeneralStyle.spacing.xs,
    paddingVertical: GeneralStyle.spacing.xs,
    backgroundColor: Colors.ivory,
    borderColor: Colors.borderSoft,
    borderWidth: 1,
    borderRadius: GeneralStyle.radius.md,
    shadowOpacity: 0,
    elevation: 0,
  },
  statusButtonActive: {
    backgroundColor: Colors.darkGreen,
    borderColor: Colors.color1,
  },
  statusButtonText: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
  },
  statusButtonTextActive: {
    color: Colors.ivory,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.color1,
  },
  meetingField: {
    minHeight: GeneralStyle.size.control,
    alignItems: 'center',
    gap: GeneralStyle.spacing.xs,
    paddingHorizontal: GeneralStyle.spacing.xs,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.white,
  },
  meetingIconBox: {
    width: GeneralStyle.size.iconMd,
    height: GeneralStyle.size.iconMd,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.color1Light,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.goldSoft,
  },
  meetingFieldText: {
    ...FontsStyle.text,
    flex: 1,
    color: Colors.darkGreen,
  },
  meetingTimeText: {
    textAlign: 'right',
    writingDirection: 'ltr',
  },
  meetingInput: {
    ...FontsStyle.text,
    flex: 1,
    minHeight: GeneralStyle.size.iconLarge,
    color: Colors.darkGreen,
    paddingVertical: 0,
  },
  selectFieldContainer: {
    width: '100%',
  },
  invalidMeetingField: {
    borderColor: Colors.danger,
    backgroundColor: Colors.dangerSoft,
  },
  validationText: {
    ...FontsStyle.text,
    color: Colors.danger,
    fontSize: FontSize.caption,
    textAlign: 'right',
  },
  availableMessage: {
    padding: GeneralStyle.spacing.sm,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.champagne,
  },
  availableMessageText: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    textAlign: 'right',
  },
  overdueMeetingBanner: {
    padding: GeneralStyle.spacing.sm,
    borderWidth: 1,
    borderColor: Colors.danger,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.dangerSoft,
  },
  overdueMeetingBannerText: {
    ...FontsStyle.subTitle,
    color: Colors.danger,
    fontSize: FontSize.small,
    textAlign: 'right',
  },
});
