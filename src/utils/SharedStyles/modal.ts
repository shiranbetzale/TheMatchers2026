import {TextStyle, ViewStyle} from 'react-native';
import Colors from '../Colors';
import {FontSize, FontsStyle} from '../FontsStyle';
import GeneralStyle from '../GeneralStyle';

const modalStyles = {
  modalOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: GeneralStyle.spacing.lg,
    backgroundColor: Colors.overlay,
  } satisfies ViewStyle,
  modalHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: GeneralStyle.spacing.sm,
  } satisfies ViewStyle,
  modalCloseButton: {
    width: GeneralStyle.size.icon,
    height: GeneralStyle.size.icon,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: GeneralStyle.radius.sm,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    backgroundColor: Colors.white,
  } satisfies ViewStyle,
  modalCloseText: {
    ...FontsStyle.text,
    width: 20,
    height: 20,
    color: Colors.darkGreen,
    fontSize: FontSize.title,
    lineHeight: 20,
    textAlign: 'center',
  } satisfies TextStyle,
};

export default modalStyles;
