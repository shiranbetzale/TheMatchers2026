import {ViewStyle} from 'react-native';
import {CardSurfaceStyle} from './exportedShapes';

const miscStyles = {
  disabled: {
    opacity: 0.5,
  } satisfies ViewStyle,
  card: {
    ...CardSurfaceStyle,
  } satisfies ViewStyle,
};

export default miscStyles;
