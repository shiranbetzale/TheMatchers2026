import {StyleSheet} from 'react-native';
import Colors from '../../utils/Colors';
import {FontSize, FontsStyle} from '../../utils/FontsStyle';
import GeneralStyle from '../../utils/GeneralStyle';
import SharedStyles from '../../utils/SharedStyles';

export const styles = StyleSheet.create({
  ...SharedStyles,
  statsRow: {
    alignItems: 'stretch',
    justifyContent: 'flex-start',
    gap: GeneralStyle.spacing.xs,
  },
  chip: {
    flex: 1,
    minWidth: 0,
    maxWidth: 160,
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 2,
    paddingVertical: GeneralStyle.spacing.sm,
    paddingHorizontal: GeneralStyle.spacing.xs,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.champagne,
  },
  value: {
    ...FontsStyle.menuTitle,
    color: Colors.color1,
    fontSize: FontSize.heading,
    lineHeight: 28,
    height: 28,
    textAlign: 'center',
  },
  label: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    fontSize: FontSize.caption,
    lineHeight: 20,
    minHeight: 40,
    textAlign: 'center',
    textAlignVertical: 'top',
  },
});
