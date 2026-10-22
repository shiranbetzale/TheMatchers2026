import {StyleSheet} from 'react-native';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';
import Colors from '../../../utils/Colors';
import SharedStyles from '../../../utils/SharedStyles';

export default StyleSheet.create({
  codeModalOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: GeneralStyle.spacing.lg,
    backgroundColor: Colors.overlay,
  },
  codeModalContent: {
    width: '100%',
    maxWidth: 420,
    padding: GeneralStyle.spacing.lg,
    borderRadius: GeneralStyle.radius.lg,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderTopWidth: 2,
    borderTopColor: Colors.premiumLine,
    backgroundColor: Colors.white,
    ...Colors.Shadow,
  },
  codeModalHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: GeneralStyle.spacing.sm,
  },
  codeModalTitle: {
    ...FontsStyle.subTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.title,
  },
  codeModalSubtitle: {
    ...FontsStyle.text,
    color: Colors.slate,
    lineHeight: 22,
  },
  codeModalCloseButton: {
    width: GeneralStyle.size.icon,
    height: GeneralStyle.size.icon,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: GeneralStyle.radius.sm,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    backgroundColor: Colors.ivory,
  },
  codeModalCloseText: {
    ...SharedStyles.iconGlyphText,
    ...FontsStyle.subTitle,
    color: Colors.darkGreen,
  },
  codeModalActions: {
    gap: GeneralStyle.spacing.sm,
    marginTop: GeneralStyle.spacing.sm,
  },
  resendButton: {
    width: '100%',
    minHeight: GeneralStyle.size.control,
    borderWidth: 0,
    backgroundColor: Colors.transparent,
  },
  resendButtonText: {
    ...FontsStyle.textDecoration,
    color: Colors.info,
  },
  verificationAlternatives: {
    width: '100%',
    gap: GeneralStyle.spacing.xs,
  },
  modalVoiceButton: {
    width: '100%',
    minHeight: GeneralStyle.size.control,
    borderColor: Colors.color1Light,
    backgroundColor: Colors.goldWash,
  },
  modalVoiceButtonText: {
    ...FontsStyle.textDecoration,
    color: Colors.darkGreen,
  },
  codeCancelButton: {
    flex: 1,
    minHeight: GeneralStyle.size.field,
    borderRadius: GeneralStyle.radius.md,
    borderColor: Colors.borderSoft,
    backgroundColor: Colors.ivory,
  },
  codeCancelButtonText: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
  },
  codeConfirmButton: {
    flex: 1,
    minHeight: GeneralStyle.size.field,
    borderRadius: GeneralStyle.radius.md,
    borderColor: Colors.premiumLine,
    backgroundColor: Colors.navyDeep,
  },
  codeConfirmButtonText: {
    ...FontsStyle.textDecoration,
    color: Colors.white,
  },
});
