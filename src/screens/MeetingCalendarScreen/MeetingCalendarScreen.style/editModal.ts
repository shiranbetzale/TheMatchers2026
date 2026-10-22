import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';
import SharedStyles from '../../../utils/SharedStyles';

export default StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: GeneralStyle.spacing.lg,
    backgroundColor: Colors.overlay,
  },
  modalScroll: {
    width: '100%',
  },
  modalScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: GeneralStyle.spacing.xl,
  },
  editModal: {
    width: '100%',
    gap: GeneralStyle.spacing.md,
    padding: GeneralStyle.spacing.lg,
    borderRadius: GeneralStyle.radius.md,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    backgroundColor: Colors.ivory,
    ...Colors.Shadow,
  },
  modalHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: GeneralStyle.spacing.sm,
  },
  modalHeaderRtl: {
    flexDirection: 'row',
  },
  modalHeaderLtr: {
    flexDirection: 'row-reverse',
  },
  modalTitle: {
    ...FontsStyle.menuTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.heading,
    textAlign: 'right',
  },
  modalCloseButton: {
    width: GeneralStyle.size.icon,
    height: GeneralStyle.size.icon,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.sm,
    backgroundColor: Colors.white,
  },
  modalCloseText: {
    ...FontsStyle.subTitle,
    ...SharedStyles.iconGlyphText,
    color: Colors.darkGreen,
  },
  modalField: {
    gap: GeneralStyle.spacing.xs,
  },
  modalFieldLabel: {
    ...FontsStyle.subTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.small,
  },
  modalInputBox: {
    minHeight: GeneralStyle.size.field,
    justifyContent: 'center',
    paddingHorizontal: GeneralStyle.spacing.md,
    paddingVertical: GeneralStyle.spacing.sm,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.sm,
    backgroundColor: Colors.white,
  },
  modalInputText: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
  },
  modalTextInput: {
    minHeight: GeneralStyle.size.field,
    paddingHorizontal: GeneralStyle.spacing.md,
    paddingVertical: GeneralStyle.spacing.sm,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.sm,
    backgroundColor: Colors.white,
    ...FontsStyle.text,
    color: Colors.darkGreen,
  },
  validationText: {
    ...FontsStyle.text,
    color: Colors.danger,
    fontSize: FontSize.caption,
  },
});
