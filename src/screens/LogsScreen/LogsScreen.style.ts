import {StyleSheet} from 'react-native';
import Colors from '../../utils/Colors';
import {FontSize, FontsStyle} from '../../utils/FontsStyle';
import GeneralStyle from '../../utils/GeneralStyle';
import SharedStyles from '../../utils/SharedStyles';

export const styles = StyleSheet.create({
  ...SharedStyles,
  headerWrapper: {
    gap: GeneralStyle.spacing.xs,
    paddingHorizontal: GeneralStyle.spacing.md,
    paddingTop: GeneralStyle.spacing.md,
    paddingBottom: GeneralStyle.spacing.sm,
    backgroundColor: Colors.ivory,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSoft,
  },
  container: {
    flex: 1,
    paddingHorizontal: GeneralStyle.spacing.md,
    paddingTop: GeneralStyle.spacing.sm,
  },
  title: {
    ...FontsStyle.wizardTitle,
    color: Colors.darkGreen,
    textAlign: 'right',
  },
  subtitle: {
    ...FontsStyle.text,
    color: Colors.slate,
    textAlign: 'right',
  },
  searchInput: {
    width: '100%',
    marginTop: GeneralStyle.spacing.xs,
    paddingHorizontal: GeneralStyle.spacing.md,
    paddingVertical: GeneralStyle.spacing.sm,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.white,
    ...FontsStyle.text,
    color: Colors.darkGreen,
  },
  listContent: {
    gap: GeneralStyle.spacing.sm,
    paddingBottom: GeneralStyle.spacing.xl,
  },
  card: {
    gap: GeneralStyle.spacing.xs,
  },
  cardRow: {
    alignItems: 'flex-start',
    gap: GeneralStyle.spacing.sm,
  },
  cardBody: {
    flex: 1,
    gap: GeneralStyle.spacing.xs,
  },
  cardHeader: {
    gap: GeneralStyle.spacing.xs,
  },
  actionText: {
    ...FontsStyle.subTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.body,
    textAlign: 'left',
    writingDirection: 'ltr',
  },
  dateText: {
    ...FontsStyle.text,
    color: Colors.slate,
    fontSize: FontSize.caption,
  },
  messageText: {
    ...FontsStyle.text,
    color: Colors.black,
    lineHeight: 22,
  },
  messageTextSuccess: {
    color: Colors.success,
  },
  messageTextError: {
    color: Colors.danger,
  },
  metaText: {
    ...FontsStyle.text,
    color: Colors.slate,
    fontSize: FontSize.caption,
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
