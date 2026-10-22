import {TextStyle, ViewStyle} from 'react-native';

const layoutStyles = {
  flex: {
    flex: 1,
  } satisfies ViewStyle,
  row: {
    flexDirection: 'row',
  } satisfies ViewStyle,
  rowReverse: {
    flexDirection: 'row-reverse',
  } satisfies ViewStyle,
  alignStart: {
    alignItems: 'flex-start',
  } satisfies ViewStyle,
  alignEnd: {
    alignItems: 'flex-end',
  } satisfies ViewStyle,
  textLeft: {
    textAlign: 'left',
    writingDirection: 'ltr',
  } satisfies TextStyle,
  textRight: {
    textAlign: 'right',
    writingDirection: 'rtl',
  } satisfies TextStyle,
};

export default layoutStyles;
