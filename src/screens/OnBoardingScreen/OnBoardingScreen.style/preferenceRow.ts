import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import GeneralStyle from '../../../utils/GeneralStyle';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';

export default StyleSheet.create({
  preferenceRow: {
    minHeight: GeneralStyle.size.largeControl,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: GeneralStyle.spacing.sm,
    paddingHorizontal: GeneralStyle.spacing.md,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.white,
  },
  preferenceLabel: {
    ...FontsStyle.text,
    color: Colors.slate,
    textAlign: 'right',
  },
  preferenceValue: {
    ...FontsStyle.subTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.large,
    textAlign: 'left',
  },
});
