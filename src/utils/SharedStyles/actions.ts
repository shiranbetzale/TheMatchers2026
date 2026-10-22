import {ViewStyle} from 'react-native';
import Colors from '../Colors';
import GeneralStyle from '../GeneralStyle';

const actionStyles = {
  actionsRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: GeneralStyle.spacing.sm,
  } satisfies ViewStyle,
  actionButton: {
    flex: 1,
    minHeight: GeneralStyle.size.field,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: GeneralStyle.radius.md,
    borderWidth: 1,
  } satisfies ViewStyle,
  primaryAction: {
    borderColor: Colors.premiumLine,
    backgroundColor: Colors.navyDeep,
  } satisfies ViewStyle,
  secondaryAction: {
    borderColor: Colors.borderSoft,
    backgroundColor: Colors.white,
  } satisfies ViewStyle,
};

export default actionStyles;
