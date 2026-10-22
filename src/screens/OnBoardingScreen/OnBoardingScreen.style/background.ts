import {Dimensions, StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';

const {width} = Dimensions.get('window');

export default StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.appBg,
  },
  bgShapeOne: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: 150,
    backgroundColor: Colors.ivory,
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
    opacity: 0.85,
  },
  bgShapeTwo: {
    position: 'absolute',
    width: width * 1.2,
    height: 82,
    top: 112,
    right: -width * 0.16,
    backgroundColor: Colors.goldWash,
    opacity: 0.9,
    transform: [{rotate: '-7deg'}],
  },
});
