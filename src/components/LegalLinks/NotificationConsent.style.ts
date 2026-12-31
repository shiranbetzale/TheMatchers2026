import {StyleSheet} from 'react-native';

import Colors from '../../utils/Colors';
import {FontsStyle} from '../../utils/FontsStyle';

export const styles = StyleSheet.create({
  container: {alignItems: 'flex-start', gap: 12, paddingHorizontal: 4},
  checkbox: {
    width: 22,
    height: 22,
    marginTop: 3,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: Colors.darkGreen,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: {backgroundColor: Colors.darkGreen},
  checkmark: {color: Colors.white, fontSize: 14, lineHeight: 16},
  label: {...FontsStyle.text, flex: 1, color: Colors.darkGreen, lineHeight: 22},
  labelRtl: {textAlign: 'right'},
  labelLtr: {textAlign: 'left'},
});
