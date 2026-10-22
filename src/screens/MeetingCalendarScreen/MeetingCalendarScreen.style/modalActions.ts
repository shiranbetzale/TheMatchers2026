import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';

export default StyleSheet.create({
  modalActions: {
    gap: GeneralStyle.spacing.sm,
  },
  modalActionsRtl: {
    flexDirection: 'row',
  },
  modalActionsLtr: {
    flexDirection: 'row-reverse',
  },
  saveButton: {
    flex: 1,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.navyDeep,
    borderColor: Colors.premiumLine,
  },
  saveButtonText: {
    ...FontsStyle.text,
    color: Colors.white,
  },
  cancelButton: {
    flex: 1,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.ivory,
    borderColor: Colors.borderSoft,
  },
  cancelButtonText: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
  },
});
