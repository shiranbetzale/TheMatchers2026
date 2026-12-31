import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';

export default StyleSheet.create({
  commitmentGateScreen: {
    flex: 1,
    backgroundColor: Colors.ivory,
  },
  commitmentOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: GeneralStyle.spacing.md,
    backgroundColor: Colors.overlay,
  },
  commitmentModal: {
    width: '100%',
    maxWidth: 390,
    padding: GeneralStyle.spacing.lg,
    borderRadius: GeneralStyle.radius.lg,
    borderWidth: 1,
    borderColor: Colors.premiumLine,
    backgroundColor: Colors.white,
    ...Colors.Shadow,
    elevation: 10,
  },
  commitmentTitle: {
    ...FontsStyle.menuTitle,
    flex: 1,
    color: Colors.darkGreen,
    fontSize: FontSize.section,
    textAlign: 'center',
  },
  commitmentHeader: {
    alignItems: 'center',
    gap: GeneralStyle.spacing.sm,
  },
  commitmentIntro: {
    ...FontsStyle.text,
    color: Colors.slate,
    marginTop: GeneralStyle.spacing.sm,
  },
  commitmentItems: {
    gap: GeneralStyle.spacing.md,
    marginVertical: GeneralStyle.spacing.lg,
  },
  commitmentItem: {
    alignItems: 'flex-start',
    gap: GeneralStyle.spacing.sm,
  },
  commitmentItemText: {
    ...FontsStyle.text,
    flex: 1,
    color: Colors.darkGreen,
    lineHeight: 24,
  },
  commitmentAcceptButton: {
    minHeight: GeneralStyle.size.action,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: GeneralStyle.radius.md,
    borderWidth: 1,
    borderColor: Colors.premiumLine,
    backgroundColor: Colors.navyDeep,
  },
  commitmentAcceptText: {
    ...FontsStyle.textDecoration,
    color: Colors.white,
    fontSize: FontSize.body,
    textAlign: 'center',
  },
  commitmentDeclineButton: {
    minHeight: GeneralStyle.size.field,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: GeneralStyle.spacing.sm,
    borderWidth: 1,
    borderColor: Colors.danger,
    backgroundColor: Colors.white,
  },
  commitmentDeclineText: {
    ...FontsStyle.textDecoration,
    color: Colors.danger,
    textAlign: 'center',
  },
});
