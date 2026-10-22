import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';

export const actionsStyles = StyleSheet.create({
  contactActions: {
    width: '100%',
    gap: GeneralStyle.spacing.sm,
    paddingTop: GeneralStyle.spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSoft,
  },
  contactAction: {
    flex: 1,
    minHeight: GeneralStyle.size.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: GeneralStyle.spacing.xs,
    paddingHorizontal: GeneralStyle.spacing.xs,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.sm,
    backgroundColor: Colors.ivory,
  },
  contactActionText: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    fontSize: FontSize.caption,
    textAlign: 'center',
  },
  actions: {
    gap: GeneralStyle.spacing.sm,
  },
  actionButton: {
    flex: 1,
    minHeight: GeneralStyle.size.control,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.sm,
    backgroundColor: Colors.white,
  },
  handledButton: {
    borderColor: Colors.darkGreen,
    backgroundColor: Colors.darkGreen,
  },
  actionButtonDisabled: {
    opacity: 0.48,
  },
  actionButtonText: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    textAlign: 'center',
  },
  handledButtonText: {
    ...FontsStyle.text,
    color: Colors.white,
    textAlign: 'center',
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: GeneralStyle.spacing.xl,
  },
  emptyText: {
    ...FontsStyle.text,
    color: Colors.slate,
    textAlign: 'center',
  },
});
