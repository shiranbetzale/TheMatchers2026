import {StyleSheet} from 'react-native';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';
import Colors from '../../../utils/Colors';

export default StyleSheet.create({
  container: {
    flex: 1,
  },
  langSwitchContainer: {
    alignItems: 'flex-end',
    paddingTop: GeneralStyle.spacing.xs,
    paddingBottom: GeneralStyle.spacing.sm,
    zIndex: 2,
  },
  langSwitchButton: {
    paddingHorizontal: GeneralStyle.spacing.sm,
    paddingVertical: GeneralStyle.spacing.xs,
    borderWidth: 1,
    borderRadius: GeneralStyle.radius.md,
    borderColor: Colors.borderSoft,
    backgroundColor: Colors.white,
    ...Colors.Shadow,
  },
  langRow: {
    alignItems: 'center',
    gap: GeneralStyle.spacing.xs,
  },
  langSwitchText: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    fontSize: FontSize.small,
  },
  errorContainer: {
    marginHorizontal: GeneralStyle.spacing.sm,
    marginTop: GeneralStyle.spacing.sm,
  },
  errorContainerBottom: {
    marginHorizontal: GeneralStyle.spacing.sm,
    marginTop: GeneralStyle.spacing.sm,
    marginBottom: 0,
  },
});
