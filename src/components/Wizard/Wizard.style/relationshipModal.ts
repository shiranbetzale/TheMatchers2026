import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';
import SharedStyles from '../../../utils/SharedStyles';

export default StyleSheet.create({
  relationshipOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: GeneralStyle.spacing.lg,
    backgroundColor: Colors.overlay,
  },
  relationshipModal: {
    width: '100%',
    maxWidth: GeneralStyle.size.modal,
    padding: GeneralStyle.spacing.md,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
  },
  relationshipFloatingButton: {
    position: 'absolute',
    left: GeneralStyle.spacing.lg,
    bottom: GeneralStyle.spacing.xl,
    width: GeneralStyle.size.action,
    height: GeneralStyle.size.action,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 27,
    borderWidth: 1,
    borderColor: Colors.premiumLine,
    backgroundColor: Colors.navyDeep,
    overflow: 'hidden',
    ...Colors.Shadow,
    elevation: 8,
    zIndex: 20,
  },
  relationshipFloatingImage: {
    width: GeneralStyle.size.action,
    height: GeneralStyle.size.action,
    borderRadius: 27,
    resizeMode: 'cover',
  },
  relationshipFloatingButtonActive: {
    borderColor: Colors.premiumLine,
    backgroundColor: Colors.navyDeep,
  },
  relationshipFloatingDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.goldDark,
  },
  relationshipHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: GeneralStyle.spacing.sm,
    gap: GeneralStyle.spacing.sm,
  },
  relationshipTitleBlock: {
    flex: 1,
    alignItems: 'flex-end',
  },
  relationshipTitle: {
    ...FontsStyle.menuTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.heading,
  },
  relationshipCloseButton: {
    width: GeneralStyle.size.icon,
    height: GeneralStyle.size.icon,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: GeneralStyle.radius.sm,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    backgroundColor: Colors.ivory,
  },
  relationshipCloseText: {
    ...SharedStyles.iconGlyphText,
    ...FontsStyle.subTitle,
    color: Colors.darkGreen,
  },
  statusOptions: {
    alignItems: 'stretch',
    gap: GeneralStyle.spacing.xs,
    marginBottom: GeneralStyle.spacing.sm,
  },
  statusOption: {
    flex: 1,
    minHeight: GeneralStyle.size.field,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.white,
  },
  statusOptionActive: {
    backgroundColor: Colors.goldWash,
    borderColor: Colors.premiumLine,
  },
  statusOptionText: {
    ...FontsStyle.subTitle,
    color: Colors.darkGreen,
    textAlign: 'center',
  },
  statusOptionTextActive: {
    color: Colors.darkGreen,
  },
  disabledOption: {
    opacity: 0.75,
  },
  relationshipActions: {
    gap: GeneralStyle.spacing.sm,
    marginTop: GeneralStyle.spacing.md,
  },
  relationshipActionButton: {
    flex: 1,
    minHeight: GeneralStyle.size.action,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: GeneralStyle.radius.md,
    borderWidth: 1,
  },
  cancelButton: {
    borderColor: Colors.premiumLine,
    backgroundColor: Colors.white,
  },
  saveButton: {
    borderColor: Colors.premiumLine,
    backgroundColor: Colors.navyDeep,
  },
  relationshipActionText: {
    ...FontsStyle.textDecoration,
    color: Colors.darkGreen,
    fontSize: FontSize.body,
    textAlign: 'center',
  },
  saveButtonText: {
    color: Colors.white,
  },
});
