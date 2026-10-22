import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';

export default StyleSheet.create({
  sectionHeader: {
    marginTop: GeneralStyle.spacing.md,
    marginBottom: GeneralStyle.spacing.sm,
  },
  sectionTitle: {
    ...FontsStyle.menuTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.section,
  },
  card: {
    marginBottom: GeneralStyle.spacing.sm,
  },
});
