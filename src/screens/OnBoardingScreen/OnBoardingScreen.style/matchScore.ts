import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import GeneralStyle from '../../../utils/GeneralStyle';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';

export default StyleSheet.create({
  matchScore: {
    alignSelf: 'center',
    width: GeneralStyle.size.media,
    height: GeneralStyle.size.media,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 59,
    borderWidth: 1,
    borderColor: Colors.premiumLine,
    backgroundColor: Colors.goldWash,
  },
  matchScoreText: {
    ...FontsStyle.menuTitle,
    color: Colors.navyDeep,
    fontSize: FontSize.displayLarge,
    textAlign: 'center',
  },
  matchScoreLabel: {
    ...FontsStyle.text,
    color: Colors.goldDark,
    fontSize: FontSize.caption,
    textAlign: 'center',
  },
  reasonRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: GeneralStyle.spacing.sm,
  },
  reasonDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Colors.premiumLine,
  },
  reasonText: {
    ...FontsStyle.text,
    flex: 1,
    color: Colors.darkGreen,
    textAlign: 'right',
  },
});
