import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';

export default StyleSheet.create({
  archiveCard: {
    gap: GeneralStyle.spacing.md,
    marginBottom: GeneralStyle.spacing.sm,
    backgroundColor: Colors.white,
  },
  relationshipBar: {
    alignItems: 'stretch',
    justifyContent: 'flex-start',
    gap: GeneralStyle.spacing.sm,
    paddingVertical: GeneralStyle.spacing.sm,
    paddingHorizontal: GeneralStyle.spacing.sm,
    borderRadius: GeneralStyle.radius.sm,
    backgroundColor: Colors.goldWash,
  },
  relationshipBarRtl: {
    flexDirection: 'column',
  },
  relationshipBarLtr: {
    flexDirection: 'column',
  },
  relationshipTextBlock: {
    gap: 4,
  },
  badgesRow: {
    alignItems: 'center',
    gap: GeneralStyle.spacing.xs,
    flexShrink: 0,
  },
  badgesRowRtl: {
    flexDirection: 'row-reverse',
  },
  badgesRowLtr: {
    flexDirection: 'row',
  },
  relationshipText: {
    ...FontsStyle.textDecoration,
    color: Colors.darkGreen,
    fontSize: FontSize.large,
    width: '100%',
  },
  textRtl: {
    textAlign: 'right',
  },
  textLtr: {
    textAlign: 'left',
  },
  relationshipBadge: {
    ...FontsStyle.text,
    color: Colors.goldDark,
    textAlign: 'center',
    paddingHorizontal: GeneralStyle.spacing.sm,
    paddingVertical: GeneralStyle.spacing.xs,
    borderWidth: 1,
    borderColor: Colors.color1Light,
    borderRadius: 999,
    backgroundColor: Colors.goldWash,
    overflow: 'hidden',
  },
  externalPartnerBadge: {
    ...FontsStyle.text,
    color: Colors.slate,
    textAlign: 'center',
    paddingHorizontal: GeneralStyle.spacing.sm,
    paddingVertical: GeneralStyle.spacing.xs,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: 999,
    backgroundColor: Colors.white,
    overflow: 'hidden',
  },
  appMatchBadge: {
    ...FontsStyle.text,
    color: Colors.success,
    textAlign: 'center',
    paddingHorizontal: GeneralStyle.spacing.sm,
    paddingVertical: GeneralStyle.spacing.xs,
    borderWidth: 1,
    borderColor: Colors.success,
    borderRadius: 999,
    backgroundColor: Colors.successSoft,
    overflow: 'hidden',
  },
});
