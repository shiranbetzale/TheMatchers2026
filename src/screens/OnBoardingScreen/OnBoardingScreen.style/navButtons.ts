import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import GeneralStyle from '../../../utils/GeneralStyle';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';

export default StyleSheet.create({
  buttonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: GeneralStyle.size.badge,
    marginHorizontal: GeneralStyle.spacing.lg,
    marginBottom: GeneralStyle.spacing.xl,
    gap: GeneralStyle.spacing.sm,
  },
  skipButton: {
    minWidth: GeneralStyle.size.badge,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: GeneralStyle.spacing.sm,
  },
  skipText: {
    ...FontsStyle.text,
    color: Colors.slate,
    fontSize: FontSize.small,
    textAlign: 'center',
  },
  prevButton: {
    minWidth: GeneralStyle.size.avatar,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: GeneralStyle.spacing.md,
    paddingVertical: GeneralStyle.spacing.sm,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.white,
  },
  prevButtonText: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    fontSize: FontSize.small,
    textAlign: 'center',
  },
  nextButton: {
    minWidth: GeneralStyle.size.label,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: GeneralStyle.spacing.lg,
    paddingVertical: GeneralStyle.spacing.sm,
    borderWidth: 1,
    borderColor: Colors.premiumLine,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.navyDeep,
  },
  nextButtonText: {
    ...FontsStyle.text,
    color: Colors.white,
    fontSize: FontSize.body,
    textAlign: 'center',
  },
});
