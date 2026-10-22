import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';

export default StyleSheet.create({
  cardsList: {
    gap: GeneralStyle.spacing.sm,
  },
  matchCard: {
    padding: 0,
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderWidth: 0,
    borderRadius: 0,
    backgroundColor: Colors.transparent,
    shadowOpacity: 0,
    shadowRadius: 0,
    shadowOffset: {width: 0, height: 0},
    elevation: 0,
  },
  matchCardWrapper: {
    position: 'relative',
  },
  deleteCandidateButton: {
    position: 'absolute',
    left: GeneralStyle.spacing.sm,
    top: GeneralStyle.spacing.sm,
    minWidth: GeneralStyle.size.iconLarge,
    height: GeneralStyle.size.iconLarge,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: GeneralStyle.spacing.xs,
    paddingHorizontal: GeneralStyle.spacing.sm,
    borderWidth: 1,
    borderColor: Colors.danger,
    borderRadius: GeneralStyle.radius.sm,
    backgroundColor: Colors.dangerSoft,
    zIndex: 2,
  },
  deleteCandidateText: {
    ...FontsStyle.text,
    color: Colors.danger,
    fontSize: FontSize.caption,
  },
  emptyStateCard: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: GeneralStyle.spacing.lg,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.white,
  },
});
