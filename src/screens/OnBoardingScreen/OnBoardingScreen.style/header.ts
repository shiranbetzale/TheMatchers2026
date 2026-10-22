import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';

export default StyleSheet.create({
  title: {
    ...FontsStyle.wizardTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.section,
    textAlign: 'center',
  },
  subtitle: {
    ...FontsStyle.text,
    color: Colors.slate,
    fontSize: FontSize.small,
    lineHeight: 23,
    textAlign: 'center',
  },
});
