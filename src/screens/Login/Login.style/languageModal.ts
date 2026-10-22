import {StyleSheet} from 'react-native';
import {FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';
import Colors from '../../../utils/Colors';

export default StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'flex-end',
  },
  modalContent: {
    width: '100%',
    backgroundColor: Colors.white,
    padding: GeneralStyle.spacing.lg,
    borderTopLeftRadius: GeneralStyle.radius.lg,
    borderTopRightRadius: GeneralStyle.radius.lg,
    borderTopWidth: 2,
    borderTopColor: Colors.color1,
  },
  modalTitle: {
    ...FontsStyle.title,
    textAlign: 'center',
  },
  languageOptions: {
    width: '100%',
    gap: GeneralStyle.spacing.sm,
  },
  modalOption: {
    width: '100%',
    minHeight: GeneralStyle.size.largeControl,
    paddingHorizontal: GeneralStyle.spacing.md,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.ivory,
  },
  modalOptionSelected: {
    borderColor: Colors.premiumLine,
    backgroundColor: Colors.navyDeep,
  },
  modalOptionText: {
    ...FontsStyle.textDecoration,
    color: Colors.darkGreen,
  },
  modalOptionTextSelected: {
    color: Colors.white,
  },
  languageCode: {
    ...FontsStyle.text,
    color: Colors.slate,
  },
});
