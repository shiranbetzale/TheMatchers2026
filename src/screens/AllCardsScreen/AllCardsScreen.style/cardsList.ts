import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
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
  matchCardFrame: {
    gap: GeneralStyle.spacing.xs,
    borderColor: Colors.borderSoft,
  },
  deleteCandidateButton: {
    // In the layout flow under the card details, so nothing is covered.
    // The app keeps RTL layout off, so flex-start is the left edge.
    alignSelf: 'flex-start',
    width: GeneralStyle.size.control,
    height: GeneralStyle.size.control,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.danger,
    borderRadius: GeneralStyle.radius.sm,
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
