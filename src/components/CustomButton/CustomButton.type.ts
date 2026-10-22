import {ReactNode} from 'react';
import {
  StyleProp,
  TextStyle,
  TouchableOpacityProps,
  ViewStyle,
} from 'react-native';

export type CustomButtonType = Omit<TouchableOpacityProps, 'style'> & {
  accessibilityLabel?: string;
  text?: string;
  customStyle?: StyleProp<ViewStyle>;
  style?: TouchableOpacityProps['style'];
  customTextStyle?: StyleProp<TextStyle>;
  isDisabled?: boolean;
  size?: 'small' | 'medium' | 'large';
  unstyled?: boolean;
  variant?:
    | 'primary'
    | 'secondary'
    | 'danger'
    | 'ghost'
    | 'icon'
    | 'iconDanger';
  children?: ReactNode;
  icon?: ReactNode;
};
