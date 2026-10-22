import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';
import SharedStyles from '../../../utils/SharedStyles';

export default StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: GeneralStyle.spacing.sm,
    paddingVertical: GeneralStyle.spacing.md,
    backgroundColor: Colors.overlay,
  },
  meetingModalScroll: {
    maxHeight: '92%',
  },
  meetingModalScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  meetingModal: {
    gap: GeneralStyle.spacing.xs,
    padding: GeneralStyle.spacing.sm,
    borderRadius: GeneralStyle.radius.lg,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    backgroundColor: Colors.ivory,
    ...Colors.Shadow,
  },
  modalHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  modalTitle: {
    ...FontsStyle.menuTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.title,
  },
  modalCloseButton: {
    width: GeneralStyle.size.icon,
    height: GeneralStyle.size.icon,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: GeneralStyle.radius.md,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    backgroundColor: Colors.white,
  },
  modalCloseText: {
    ...FontsStyle.text,
    ...SharedStyles.iconGlyphText,
    color: Colors.darkGreen,
  },
  modalSaveButton: {
    flex: 1,
    marginTop: 4,
    paddingVertical: GeneralStyle.spacing.sm,
    backgroundColor: Colors.darkGreen,
    borderColor: Colors.color1,
  },
  modalSaveText: {
    ...FontsStyle.text,
    color: Colors.ivory,
  },
  modalActions: {
    gap: GeneralStyle.spacing.sm,
  },
  modalCancelButton: {
    flex: 1,
    marginTop: 4,
    paddingVertical: GeneralStyle.spacing.sm,
    backgroundColor: Colors.white,
    borderColor: Colors.borderSoft,
  },
  modalCancelText: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
  },
});
