import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';

export default StyleSheet.create({
  dayGroup: {
    gap: GeneralStyle.spacing.sm,
    marginTop: GeneralStyle.spacing.sm,
  },
  dayTitle: {
    ...FontsStyle.textDecoration,
    color: Colors.darkGreen,
    fontSize: FontSize.section,
    textAlign: 'right',
    paddingHorizontal: GeneralStyle.spacing.sm,
  },
});
