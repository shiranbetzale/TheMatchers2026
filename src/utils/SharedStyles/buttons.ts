import {TextStyle, ViewStyle} from 'react-native';
import Colors from '../Colors';
import {FontsStyle} from '../FontsStyle';
import GeneralStyle from '../GeneralStyle';

const buttonStyles = {
  buttonBase: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: GeneralStyle.spacing.lg,
    borderWidth: 1,
    borderRadius: GeneralStyle.radius.md,
  } satisfies ViewStyle,
  buttonSmall: {
    minHeight: GeneralStyle.size.control,
    paddingVertical: GeneralStyle.spacing.xs,
  } satisfies ViewStyle,
  buttonMedium: {
    minHeight: GeneralStyle.size.action,
    paddingVertical: GeneralStyle.spacing.sm,
  } satisfies ViewStyle,
  buttonLarge: {
    minHeight: GeneralStyle.size.largeControl,
    paddingVertical: GeneralStyle.spacing.md,
  } satisfies ViewStyle,
  buttonPrimary: {
    borderColor: Colors.premiumLine,
    backgroundColor: Colors.navyDeep,
    ...Colors.Shadow,
  } satisfies ViewStyle,
  buttonSecondary: {
    borderColor: Colors.borderSoft,
    backgroundColor: Colors.white,
  } satisfies ViewStyle,
  buttonDanger: {
    borderColor: Colors.danger,
    backgroundColor: Colors.danger,
  } satisfies ViewStyle,
  buttonGhost: {
    borderColor: Colors.transparent,
    backgroundColor: Colors.transparent,
  } satisfies ViewStyle,
  buttonPrimaryText: {
    ...FontsStyle.textDecoration,
    color: Colors.white,
    textAlign: 'center',
  } satisfies TextStyle,
  buttonSecondaryText: {
    ...FontsStyle.textDecoration,
    color: Colors.darkGreen,
    textAlign: 'center',
  } satisfies TextStyle,
  buttonDangerText: {
    ...FontsStyle.textDecoration,
    color: Colors.white,
    textAlign: 'center',
  } satisfies TextStyle,
  buttonGhostText: {
    ...FontsStyle.textDecoration,
    color: Colors.darkGreen,
    textAlign: 'center',
  } satisfies TextStyle,
};

export default buttonStyles;
