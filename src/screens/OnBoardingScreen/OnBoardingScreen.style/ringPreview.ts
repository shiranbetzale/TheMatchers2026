import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import GeneralStyle from '../../../utils/GeneralStyle';
import {CardBorderStyle} from '../../../utils/SharedStyles';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';

export default StyleSheet.create({
  ringPreviewStage: {
    minHeight: 126,
    justifyContent: 'center',
    padding: GeneralStyle.spacing.md,
  },
  ringCard: {
    ...CardBorderStyle,
    minHeight: GeneralStyle.size.avatar,
    justifyContent: 'center',
    gap: GeneralStyle.spacing.xs,
    paddingHorizontal: GeneralStyle.spacing.md,
    paddingVertical: GeneralStyle.spacing.sm,
    backgroundColor: Colors.white,
  },
  ringCardName: {
    ...FontsStyle.subTitle,
    color: Colors.darkGreen,
    textAlign: 'right',
  },
  ringCardMeta: {
    ...FontsStyle.text,
    color: Colors.slate,
    textAlign: 'right',
  },
  floatingRingButton: {
    position: 'absolute',
    left: GeneralStyle.spacing.lg,
    bottom: 0,
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: GeneralStyle.radius.lg,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    ...Colors.Shadow,
  },
  floatingRingLogo: {
    width: 64,
    height: 64,
    borderRadius: GeneralStyle.radius.md,
  },
  ringActions: {
    flexDirection: 'row-reverse',
    justifyContent: 'center',
    gap: GeneralStyle.spacing.sm,
  },
  ringActionPill: {
    minWidth: GeneralStyle.size.avatar,
    alignItems: 'center',
    paddingHorizontal: GeneralStyle.spacing.md,
    paddingVertical: GeneralStyle.spacing.xs,
    borderRadius: GeneralStyle.radius.sm,
    backgroundColor: Colors.goldWash,
    borderWidth: 1,
    borderColor: Colors.premiumLine,
  },
  ringActionText: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    fontSize: FontSize.caption,
    textAlign: 'center',
  },
  ringPreviewNote: {
    ...FontsStyle.text,
    color: Colors.slate,
    fontSize: FontSize.caption,
    lineHeight: 20,
    textAlign: 'center',
  },
});
