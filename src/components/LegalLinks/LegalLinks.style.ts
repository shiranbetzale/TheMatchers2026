import {StyleSheet} from 'react-native';

import Colors from '../../utils/Colors';
import {FontsStyle} from '../../utils/FontsStyle';

const linkText = {...FontsStyle.text, color: Colors.darkGreen};

export const styles = StyleSheet.create({
  container: {alignItems: 'center', marginTop: 12},
  agreement: {color: Colors.darkGreen, textAlign: 'center'},
  links: {flexWrap: 'wrap', justifyContent: 'center'},
  link: {...linkText, textDecorationLine: 'underline'},
  separator: {...linkText, textDecorationLine: 'none'},
});
