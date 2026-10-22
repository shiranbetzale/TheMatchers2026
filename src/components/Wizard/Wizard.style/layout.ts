import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';

export default StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
  },
  wizardContainer: {
    borderBottomWidth: 1,
    paddingHorizontal: GeneralStyle.spacing.md,
    paddingTop: GeneralStyle.spacing.md,
    paddingBottom: GeneralStyle.spacing.sm,
    backgroundColor: Colors.ivory,
    borderBottomColor: Colors.borderSoft,
    ...Colors.Shadow,
  },
  headerTopRow: {
    justifyContent: 'space-between',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: GeneralStyle.spacing.sm,
  },
  containerDynamicComp: {
    flex: 1,
    minHeight: 0,
    backgroundColor: Colors.transparent,
  },
  errorContainer: {
    paddingHorizontal: GeneralStyle.spacing.sm,
    paddingTop: GeneralStyle.spacing.sm,
  },
  formExitButton: {
    minWidth: GeneralStyle.size.avatarSmall,
    minHeight: GeneralStyle.size.control,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: GeneralStyle.spacing.xs,
    borderColor: Colors.danger,
    backgroundColor: Colors.dangerSoft,
  },
  formExitButtonText: {
    ...FontsStyle.textDecoration,
    color: Colors.danger,
  },
  titleContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: GeneralStyle.spacing.sm,
  },
  title: {
    ...FontsStyle.wizardTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.section,
    textAlign: 'center',
  },
  stepCaption: {
    ...FontsStyle.text,
    color: Colors.slate,
    fontSize: FontSize.caption,
    textAlign: 'center',
    marginTop: 2,
  },
});
