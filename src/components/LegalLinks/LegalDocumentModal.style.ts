import {StyleSheet} from 'react-native';

import Colors from '../../utils/Colors';
import {FontsStyle} from '../../utils/FontsStyle';

export const styles = StyleSheet.create({
  backdrop: StyleSheet.absoluteFill,
  rtl: {textAlign: 'right', writingDirection: 'rtl'},
  ltr: {textAlign: 'left', writingDirection: 'ltr'},
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: Colors.overlay,
  },
  card: {
    width: '100%',
    height: '85%',
    backgroundColor: Colors.white,
    borderRadius: 18,
    padding: 20,
  },
  title: {
    ...FontsStyle.textDecoration,
    color: Colors.darkGreen,
    flex: 1,
  },
  scroll: {
    flex: 1,
    marginTop: 12,
  },
  content: {
    paddingBottom: 16,
  },
  meta: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    opacity: 0.7,
    marginBottom: 12,
  },
  heading: {
    ...FontsStyle.textDecoration,
    color: Colors.darkGreen,
    marginTop: 14,
    marginBottom: 4,
  },
  paragraph: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    lineHeight: 22,
    marginBottom: 6,
  },
  list: {
    marginBottom: 6,
  },
  item: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    lineHeight: 22,
    marginBottom: 4,
  },
});
