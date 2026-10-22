import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';

export const cardStyles = StyleSheet.create({
  card: {
    gap: GeneralStyle.spacing.md,
  },
  cardHeader: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: GeneralStyle.spacing.sm,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  requestName: {
    ...FontsStyle.subTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.title,
  },
  requestMeta: {
    ...FontsStyle.text,
    color: Colors.slate,
    fontSize: FontSize.caption,
    lineHeight: 19,
  },
  statusBadge: {
    flexShrink: 0,
    paddingHorizontal: GeneralStyle.spacing.sm,
    paddingVertical: GeneralStyle.spacing.xs,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.sm,
    backgroundColor: Colors.surfaceMuted,
  },
  statusBadgeNew: {
    borderColor: Colors.premiumLine,
    backgroundColor: Colors.goldWash,
  },
  statusBadgeHandled: {
    borderColor: Colors.darkGreen,
    backgroundColor: Colors.successSoft,
  },
  statusText: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    fontSize: FontSize.caption,
    textAlign: 'center',
  },
  messageText: {
    ...FontsStyle.text,
    color: Colors.black,
    lineHeight: 23,
  },
  emailError: {
    ...FontsStyle.text,
    color: Colors.danger,
    fontSize: FontSize.caption,
    textAlign: 'right',
  },
});
