import {type Animated, StyleSheet} from 'react-native';

import Colors from './Colors';

export const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.overlaySoft,
  },
  glowRing: {
    width: 100,
    height: 100,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(197, 155, 69, 0.16)',
  },
  iconBackground: {
    width: 88,
    height: 88,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.navyDeep,
    borderWidth: 3,
    borderColor: Colors.color1,
    shadowColor: Colors.navyDeep,
    shadowOffset: {width: 0, height: 10},
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 10,
  },
  icon: {
    width: 56,
    height: 56,
  },
});

export const getPulseStyle = (
  scale: Animated.AnimatedInterpolation<number>,
) => ({
  transform: [{scale}],
});
