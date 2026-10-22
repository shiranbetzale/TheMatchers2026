import {ImageStyle, ViewStyle} from 'react-native';
import Colors from '../Colors';
import GeneralStyle from '../GeneralStyle';

export const CardBorderStyle = {
  borderWidth: 1,
  borderColor: Colors.borderSoft,
  borderRadius: GeneralStyle.radius.md,
} satisfies ViewStyle;

export const ProfileImageStyle = {
  width: GeneralStyle.size.profileImage,
  height: GeneralStyle.size.profileImage,
  borderRadius: GeneralStyle.size.profileImage / 2,
  borderWidth: 1,
  borderColor: Colors.borderSoft,
  backgroundColor: Colors.white,
  overflow: 'hidden',
} satisfies ImageStyle;

export const CardSurfaceStyle = {
  width: '100%',
  padding: GeneralStyle.spacing.md,
  ...CardBorderStyle,
  backgroundColor: Colors.ivory,
} satisfies ViewStyle;
