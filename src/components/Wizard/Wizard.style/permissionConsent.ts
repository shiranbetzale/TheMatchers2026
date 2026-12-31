import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';

// Inline consent shown on the last step of a new candidate card. It replaces
// the separate registrar question, so no extra modal is needed.
export default StyleSheet.create({
  permissionConsent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: GeneralStyle.spacing.sm,
    marginHorizontal: GeneralStyle.spacing.md,
    marginBottom: GeneralStyle.spacing.md,
    padding: GeneralStyle.spacing.md,
    borderRadius: GeneralStyle.radius.md,
    borderWidth: 1,
    borderColor: Colors.premiumLine,
    backgroundColor: Colors.white,
  },
  permissionConsentText: {
    ...FontsStyle.text,
    flex: 1,
    color: Colors.darkGreen,
    lineHeight: 22,
  },
});
