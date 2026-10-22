import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import GeneralStyle from '../../../utils/GeneralStyle';

export default StyleSheet.create({
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: GeneralStyle.spacing.sm,
    marginBottom: GeneralStyle.spacing.md,
    zIndex: 2,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border,
    marginHorizontal: 5,
  },
  activeDot: {
    width: 26,
    backgroundColor: Colors.premiumLine,
  },
});
