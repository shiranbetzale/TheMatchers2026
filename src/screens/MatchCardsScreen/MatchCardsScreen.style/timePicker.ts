import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';

export default StyleSheet.create({
  inlineTimePicker: {
    gap: GeneralStyle.spacing.xs,
    padding: GeneralStyle.spacing.xs,
    borderRadius: GeneralStyle.radius.md,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    backgroundColor: Colors.white,
  },
  timePickerValue: {
    ...FontsStyle.menuTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.display,
    textAlign: 'center',
    writingDirection: 'ltr',
  },
  timePickerColumns: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: GeneralStyle.spacing.sm,
  },
  timePickerColumn: {
    flex: 1,
    alignItems: 'center',
    gap: GeneralStyle.spacing.xs,
  },
  timePickerSeparator: {
    width: 1,
    height: GeneralStyle.size.avatar,
    backgroundColor: Colors.borderSoft,
  },
  timePickerLabel: {
    ...FontsStyle.text,
    color: Colors.slate,
    textAlign: 'center',
  },
  timePickerButton: {
    width: GeneralStyle.size.control,
    height: GeneralStyle.size.icon,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: GeneralStyle.radius.md,
    borderWidth: 1,
    borderColor: Colors.color1Light,
    backgroundColor: Colors.goldSoft,
  },
  timePickerButtonText: {
    ...FontsStyle.subTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.section,
    lineHeight: 28,
  },
  timePickerPart: {
    ...FontsStyle.menuTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.section,
    textAlign: 'center',
    writingDirection: 'ltr',
  },
  timePickerConfirmButton: {
    marginTop: GeneralStyle.spacing.xs,
    paddingVertical: GeneralStyle.spacing.sm,
    backgroundColor: Colors.darkGreen,
    borderColor: Colors.color1,
  },
});
