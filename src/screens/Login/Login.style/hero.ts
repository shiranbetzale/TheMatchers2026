import {StyleSheet} from 'react-native';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';
import Colors from '../../../utils/Colors';

export default StyleSheet.create({
  title: {
    ...FontsStyle.title,
    marginBottom: GeneralStyle.spacing.xs,
    color: Colors.darkGreen,
    zIndex: 2,
    lineHeight: 30,
  },
  heroContent: {
    alignItems: 'center',
    paddingBottom: GeneralStyle.spacing.md,
    marginBottom: GeneralStyle.spacing.md,
  },
  brandMark: {
    alignSelf: 'center',
    width: GeneralStyle.size.largeControl,
    height: GeneralStyle.size.largeControl,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: GeneralStyle.spacing.sm,
    backgroundColor: Colors.goldWash,
    borderWidth: 1,
    borderColor: Colors.color1Light,
  },
  brandMarkText: {
    ...FontsStyle.textDecoration,
    fontSize: FontSize.large,
    color: Colors.goldDark,
    letterSpacing: 0,
  },
  eyebrow: {
    ...FontsStyle.textDecoration,
    color: Colors.goldDark,
    textAlign: 'center',
    fontSize: FontSize.small,
    marginBottom: GeneralStyle.spacing.xs,
  },
  subtitle: {
    ...FontsStyle.text,
    color: Colors.slate,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: GeneralStyle.spacing.lg,
  },
});
