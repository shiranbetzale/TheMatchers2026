import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import GeneralStyle from '../../../utils/GeneralStyle';

export default StyleSheet.create({
  progressTrack: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: GeneralStyle.spacing.xs,
    marginTop: GeneralStyle.spacing.sm,
  },
  progressDot: {
    width: GeneralStyle.size.iconLarge,
    height: 4,
    borderRadius: 999,
    backgroundColor: Colors.line,
  },
  progressDotActive: {
    backgroundColor: Colors.premiumLine,
  },
});
