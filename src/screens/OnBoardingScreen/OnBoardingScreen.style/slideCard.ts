import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import GeneralStyle from '../../../utils/GeneralStyle';
import {CardBorderStyle} from '../../../utils/SharedStyles';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';

export default StyleSheet.create({
  slide: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: GeneralStyle.spacing.lg,
    paddingTop: GeneralStyle.spacing.xl,
  },
  slideCard: {
    ...CardBorderStyle,
    width: '100%',
    minHeight: 520,
    justifyContent: 'space-between',
    padding: GeneralStyle.spacing.lg,
    backgroundColor: Colors.white,
    ...Colors.Shadow,
  },
  eyebrow: {
    ...FontsStyle.text,
    color: Colors.goldDark,
    fontSize: FontSize.caption,
    textAlign: 'center',
  },
});
