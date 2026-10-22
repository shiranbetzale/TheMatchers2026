import React from 'react';
import CopySvg from '../../assets/images/copy.svg';
import Colors from '../../utils/Colors';

type CopyIconProps = {
  color?: string;
  size?: number;
};

const CopyIcon = ({color = Colors.slate, size = 16}: CopyIconProps) => (
  <CopySvg width={size} height={size} color={color} />
);

export default CopyIcon;
