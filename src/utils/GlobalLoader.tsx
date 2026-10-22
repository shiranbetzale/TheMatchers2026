import React, {useEffect, useRef} from 'react';
import {Animated, Easing, StyleSheet, View} from 'react-native';
import {useLoading} from './LoadingProvider';
import Colors from './Colors';
import CustomModal from '../components/CustomModal/CustomModal';

export const GlobalLoaderVisual = ({active = true}: {active?: boolean}) => {
  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) {
      pulseAnim.setValue(0);
      return;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    animation.start();

    return () => animation.stop();
  }, [active, pulseAnim]);

  const iconScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 1.06],
  });

  return (
    <Animated.View style={[styles.glowRing, {transform: [{scale: iconScale}]}]}>
      <View style={styles.iconBackground}>
        <Animated.Image
          source={require('../assets/images/logo.png')}
          style={styles.icon}
          resizeMode="contain"
        />
      </View>
    </Animated.View>
  );
};

const GlobalLoader = () => {
  const {isLoading} = useLoading();

  return (
    <CustomModal
      transparent
      visible={isLoading}
      animationType="fade"
      statusBarTranslucent>
      <View
        accessible
        accessibilityLabel="loading"
        accessibilityRole="progressbar"
        accessibilityState={{busy: isLoading}}
        style={styles.overlay}>
        <GlobalLoaderVisual active={isLoading} />
      </View>
    </CustomModal>
  );
};

const styles = StyleSheet.create({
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

export default GlobalLoader;
