import {StyleSheet} from 'react-native';
import Colors from '../../utils/Colors';
import {FontSize, FontsStyle} from '../../utils/FontsStyle';
import GeneralStyle from '../../utils/GeneralStyle';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    gap: GeneralStyle.spacing.md,
    paddingBottom: GeneralStyle.spacing.lg,
  },
  headerCard: {
    gap: GeneralStyle.spacing.xs,
  },
  title: {
    ...FontsStyle.textDecoration,
    fontSize: FontSize.heading,
    color: Colors.navyDeep,
  },
  subtitle: {
    ...FontsStyle.text,
    color: Colors.slate,
  },
  candidateCard: {
    gap: GeneralStyle.spacing.xs,
  },
  candidateRow: {
    alignItems: 'center',
    gap: GeneralStyle.spacing.md,
  },
  candidateImageWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceMuted,
  },
  candidateImage: {
    width: '100%',
    height: '100%',
  },
  candidateDetails: {
    flex: 1,
    gap: GeneralStyle.spacing.xs,
  },
  // Details sit on the same side as the text: the native layout is LTR, so the
  // start side of an RTL screen is the right side.
  alignStart: {
    alignItems: 'flex-start',
  },
  alignEnd: {
    alignItems: 'flex-end',
  },
  // Status badge: a pill whose colors follow the candidate's status.
  statusBadge: {
    ...FontsStyle.text,
    overflow: 'hidden',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: GeneralStyle.spacing.sm,
    paddingVertical: GeneralStyle.spacing.xs,
  },
  statusBadgeActive: {
    color: Colors.darkGreen,
    backgroundColor: Colors.softBlue,
    borderColor: Colors.borderSoft,
  },
  statusBadgeArchived: {
    color: Colors.slate,
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
  },
  statusBadgeEngaged: {
    color: Colors.goldDark,
    backgroundColor: Colors.goldSoft,
    borderColor: Colors.goldDark,
  },
  emptyCard: {
    gap: GeneralStyle.spacing.sm,
    marginTop: GeneralStyle.spacing.md,
  },
  emptyTitle: {
    ...FontsStyle.textDecoration,
    fontSize: FontSize.heading,
    color: Colors.navyDeep,
  },
  childName: {
    ...FontsStyle.textDecoration,
    color: Colors.navyDeep,
  },
  emptyText: {
    ...FontsStyle.text,
    color: Colors.slate,
  },
  emptyButton: {
    marginTop: GeneralStyle.spacing.sm,
  },
  textRtl: {
    textAlign: 'right',
  },
  textLtr: {
    textAlign: 'left',
  },
});
