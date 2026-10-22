import {StyleSheet} from 'react-native';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';
import Colors from '../../../utils/Colors';

export default StyleSheet.create({
  whiteCardContainer: {
    alignSelf: 'center',
    maxWidth: GeneralStyle.size.content,
    marginTop: GeneralStyle.spacing.md,
    padding: GeneralStyle.spacing.lg,
  },
  formContent: {
    width: '100%',
  },
  space: {
    marginVertical: GeneralStyle.spacing.sm,
  },
  loginButton: {
    minHeight: GeneralStyle.size.largeControl,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.navyDeep,
    borderColor: Colors.premiumLine,
    borderBottomWidth: 2,
  },
  loginButtonText: {
    ...FontsStyle.textDecoration,
    color: Colors.white,
    fontSize: FontSize.large,
  },
  voiceButton: {
    width: '100%',
    minHeight: GeneralStyle.size.field,
    marginTop: GeneralStyle.spacing.xs,
    borderColor: Colors.color1Light,
    backgroundColor: Colors.goldWash,
  },
  voiceButtonText: {
    ...FontsStyle.textDecoration,
    color: Colors.darkGreen,
  },
});
