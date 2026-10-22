import {StyleSheet} from 'react-native';

import {FontSize, FontsStyle} from './FontsStyle';
import SharedStyles from './SharedStyles';
import Colors from './Colors';
import GeneralStyle from './GeneralStyle';

export const styles = StyleSheet.create({
  ...SharedStyles,
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: Colors.overlay,
  },
  card: {
    width: '100%',
    maxWidth: GeneralStyle.size.modal,
    overflow: 'hidden',
    borderWidth: 2,
    borderRadius: GeneralStyle.radius.md,
    padding: GeneralStyle.spacing.lg,
    paddingTop: GeneralStyle.spacing.xl,
    backgroundColor: Colors.white,
    shadowColor: Colors.black,
    shadowOffset: {width: 0, height: 10},
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 8,
  },
  headerCloseButton: {
    position: 'absolute',
    top: GeneralStyle.spacing.sm,
    width: GeneralStyle.size.icon,
    height: GeneralStyle.size.icon,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: GeneralStyle.radius.sm,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    backgroundColor: Colors.white,
    zIndex: 2,
  },
  closeButtonRtl: {
    left: GeneralStyle.spacing.sm,
  },
  closeButtonLtr: {
    right: GeneralStyle.spacing.sm,
  },
  body: {
    alignItems: 'center',
    gap: GeneralStyle.spacing.sm,
    paddingTop: GeneralStyle.spacing.md,
  },
  iconWrap: {
    width: GeneralStyle.size.badge,
    height: GeneralStyle.size.badge,
    borderRadius: GeneralStyle.size.badge / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    ...FontsStyle.textDecoration,
    fontSize: FontSize.iconLarge,
    lineHeight: 40,
    textAlign: 'center',
  },
  infoIconWrap: {
    borderWidth: 0,
    backgroundColor: Colors.transparent,
  },
  title: {
    ...FontsStyle.textDecoration,
    width: '100%',
    color: Colors.darkGreen,
    fontSize: FontSize.heading,
    lineHeight: 28,
    textAlign: 'center',
  },
  message: {
    ...FontsStyle.text,
    width: '100%',
    color: Colors.slate,
    fontSize: FontSize.body,
    lineHeight: 24,
    textAlign: 'center',
  },
  actionsRow: {
    gap: 10,
    marginTop: 18,
  },
  actionButton: {
    flex: 1,
    minHeight: GeneralStyle.size.control,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  cancelButton: {
    backgroundColor: Colors.surfaceMuted,
  },
  cancelText: {
    ...FontsStyle.textDecoration,
    color: Colors.slate,
    fontSize: FontSize.small,
  },
  confirmText: {
    ...FontsStyle.textDecoration,
    color: Colors.white,
    fontSize: FontSize.small,
  },
});
