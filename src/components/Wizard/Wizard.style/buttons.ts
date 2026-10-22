import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import GeneralStyle from '../../../utils/GeneralStyle';
import {FontsStyle} from '../../../utils/FontsStyle';

export default StyleSheet.create({
  btn: {
    minWidth: GeneralStyle.size.avatarSmall,
    minHeight: GeneralStyle.size.control,
    paddingHorizontal: GeneralStyle.spacing.md,
    paddingVertical: GeneralStyle.spacing.sm,
    backgroundColor: Colors.ivory,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.md,
    borderBottomColor: Colors.color1Light,
    shadowOpacity: 0,
    elevation: 0,
  },
  btnPlaceholder: {
    minWidth: GeneralStyle.size.avatarSmall,
  },
  primaryBtn: {
    backgroundColor: Colors.navyDeep,
    borderColor: Colors.premiumLine,
  },
  btnText: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
  },
  primaryBtnText: {
    color: Colors.white,
  },
});
