import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';

export default StyleSheet.create({
  restoreButton: {
    flex: 1,
    minHeight: GeneralStyle.size.control,
    alignItems: 'center',
    justifyContent: 'center',
    gap: GeneralStyle.spacing.xs,
    backgroundColor: Colors.white,
    borderColor: Colors.premiumLine,
    shadowOpacity: 0,
    elevation: 0,
  },
  restoreButtonRtl: {
    flexDirection: 'row-reverse',
  },
  restoreButtonLtr: {
    flexDirection: 'row',
  },
  restoreButtonText: {
    ...FontsStyle.textDecoration,
    color: Colors.darkGreen,
  },
  archiveActions: {
    width: '100%',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: GeneralStyle.spacing.sm,
  },
  deleteCandidateButton: {
    width: GeneralStyle.size.control,
    height: GeneralStyle.size.control,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.danger,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.dangerSoft,
  },
});
