import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';

export default StyleSheet.create({
  registrationModeModal: {
    width: '100%',
    maxWidth: 390,
    padding: GeneralStyle.spacing.lg,
    borderWidth: 2,
    borderColor: Colors.info,
    borderRadius: GeneralStyle.radius.lg,
    backgroundColor: Colors.white,
    ...Colors.Shadow,
    elevation: 10,
  },
  registrationModeClose: {
    alignSelf: 'flex-start',
  },
  registrationModeIconWrap: {
    width: GeneralStyle.size.badge,
    height: GeneralStyle.size.badge,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: GeneralStyle.spacing.sm,
    marginBottom: GeneralStyle.spacing.md,
    borderWidth: 2,
    borderColor: Colors.info,
    borderRadius: GeneralStyle.size.badge / 2,
    backgroundColor: Colors.softBlue,
  },
  registrationModeTitle: {
    ...FontsStyle.wizardTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.section,
    textAlign: 'center',
  },
  registrationModeDescription: {
    ...FontsStyle.text,
    color: Colors.slate,
    marginTop: GeneralStyle.spacing.sm,
    textAlign: 'center',
  },
  registrationModeActions: {
    gap: GeneralStyle.spacing.sm,
    marginTop: GeneralStyle.spacing.lg,
  },
  registrationModeButton: {
    flex: 1,
    minHeight: GeneralStyle.size.action,
  },
});
