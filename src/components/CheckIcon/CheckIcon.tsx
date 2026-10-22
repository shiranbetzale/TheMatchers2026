import React from 'react';
import CheckSvg from '../../assets/images/check.svg';
import Colors from '../../utils/Colors';

type CheckIconProps = {
  color?: string;
  size?: number;
};

const CheckIcon = ({color = Colors.darkGreen, size = 16}: CheckIconProps) => (
  <CheckSvg width={size} height={size} color={color} />
);

export default CheckIcon;
