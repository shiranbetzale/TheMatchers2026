import {StyleSheet} from 'react-native';
import Colors from '../../utils/Colors';
import GeneralStyle from '../../utils/GeneralStyle';

export const styles = StyleSheet.create({
  container: {
    gap: GeneralStyle.spacing.md,
    padding: GeneralStyle.spacing.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: GeneralStyle.spacing.sm,
    justifyContent: 'center',
  },
  actionButton: {
    flex: 1,
    borderRadius: GeneralStyle.radius.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GeneralStyle.spacing.sm,
    justifyContent: 'flex-end',
  },
  item: {
    width: '31%',
    gap: GeneralStyle.spacing.xs,
  },
  tile: {
    width: '100%',
    aspectRatio: 0.78,
    borderRadius: GeneralStyle.radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    backgroundColor: Colors.white,
  },
  imageArea: {
    flex: 1,
  },
  selectFooter: {
    alignItems: 'center',
    gap: GeneralStyle.spacing.xs,
  },
  selectCaption: {
    color: Colors.slate,
    fontSize: 12,
    textAlign: 'center',
  },
  selectCaptionSelected: {
    color: Colors.goldDark,
  },
  hint: {
    color: Colors.slate,
    textAlign: 'center',
    fontSize: 12,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  previewButton: {
    width: '100%',
    height: '100%',
  },
  removeButton: {
    position: 'absolute',
    top: 6,
    left: 6,
    width: GeneralStyle.size.iconSm,
    height: GeneralStyle.size.iconSm,
    borderRadius: GeneralStyle.size.iconSm / 2,
    borderWidth: 1,
    borderColor: Colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  tileSelected: {
    borderWidth: 2,
    borderColor: Colors.premiumLine,
  },
  selectButton: {
    width: GeneralStyle.size.iconSm,
    height: GeneralStyle.size.iconSm,
    borderRadius: GeneralStyle.size.iconSm / 2,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  selectButtonSelected: {
    backgroundColor: Colors.goldWash,
    borderColor: Colors.premiumLine,
  },
  emptyState: {
    minHeight: 160,
    borderRadius: GeneralStyle.radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.borderSoft,
    backgroundColor: Colors.ivory,
    alignItems: 'center',
    justifyContent: 'center',
    padding: GeneralStyle.spacing.lg,
  },
  emptyText: {
    color: Colors.slate,
    textAlign: 'center',
  },
  errorText: {
    color: Colors.danger,
    textAlign: 'center',
  },
});
