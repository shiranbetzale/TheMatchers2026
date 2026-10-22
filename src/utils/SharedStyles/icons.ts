import {TextStyle, ViewStyle} from 'react-native';
import Colors from '../Colors';
import {FontSize} from '../FontsStyle';
import GeneralStyle from '../GeneralStyle';

const iconStyles = {
  iconButton: {
    width: GeneralStyle.size.field,
    height: GeneralStyle.size.field,
    alignItems: 'center',
    justifyContent: 'center',
    padding: GeneralStyle.spacing.sm,
    borderWidth: 1,
    borderColor: Colors.color1Light,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.ivory,
    ...Colors.Shadow,
  } satisfies ViewStyle,
  iconButtonDanger: {
    width: GeneralStyle.size.field,
    height: GeneralStyle.size.field,
    alignItems: 'center',
    justifyContent: 'center',
    padding: GeneralStyle.spacing.sm,
    borderWidth: 1,
    borderColor: Colors.danger,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.dangerSoft,
  } satisfies ViewStyle,
  iconGlyphText: {
    width: 20,
    height: 20,
    fontSize: FontSize.title,
    lineHeight: 20,
    textAlign: 'center',
  } satisfies TextStyle,
};

export default iconStyles;
