import React from 'react';

import CustomButton from '../CustomButton/CustomButton';
import EyeSvg from '../../assets/images/eye.svg';
import EyeOffSvg from '../../assets/images/eyeOff.svg';
import Colors from '../../utils/Colors';
import {styles} from './CustomInput.style';

type SecureToggleButtonProps = {
  testID: string;
  isRTL: boolean;
  isSecure: boolean;
  onToggle: () => void;
};

const SecureToggleButton = ({testID, isRTL, isSecure, onToggle}: SecureToggleButtonProps) => (
  <CustomButton
    unstyled
    testID={testID}
    accessibilityLabel={isSecure ? 'showPassword' : 'hidePassword'}
    onPress={onToggle}
    style={[styles.toggleSecure, isRTL && styles.toggleSecureRtl]}>
    {isSecure ? (
      <EyeSvg width={18} height={18} color={Colors.darkGreen} />
    ) : (
      <EyeOffSvg width={18} height={18} color={Colors.darkGreen} />
    )}
  </CustomButton>
);

export default SecureToggleButton;
