import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';

export default StyleSheet.create({
  aiScoreBar: {
    alignItems: 'center',
    gap: GeneralStyle.spacing.sm,
    marginBottom: GeneralStyle.spacing.xs,
    padding: GeneralStyle.spacing.sm,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.goldWash,
  },
  aiScoreBadge: {
    minWidth: 70,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: GeneralStyle.spacing.xs,
    paddingHorizontal: GeneralStyle.spacing.sm,
    borderRadius: GeneralStyle.radius.md,
    borderWidth: 1,
    borderColor: Colors.premiumLine,
    backgroundColor: Colors.white,
  },
  aiScoreValue: {
    ...FontsStyle.menuTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.title,
    textAlign: 'center',
  },
  aiScoreLabel: {
    ...FontsStyle.text,
    color: Colors.goldDark,
    fontSize: FontSize.caption,
    textAlign: 'center',
  },
  aiReasons: {
    flex: 1,
  },
  aiReasonsTitle: {
    ...FontsStyle.menuTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.section,
  },
  aiReasonsText: {
    ...FontsStyle.text,
    color: Colors.slate,
    fontSize: FontSize.caption,
    marginTop: 2,
  },
});
