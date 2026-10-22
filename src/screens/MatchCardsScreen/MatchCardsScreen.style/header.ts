import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';
import GeneralStyle from '../../../utils/GeneralStyle';

export default StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
  },
  svContainer: {
    padding: GeneralStyle.spacing.sm,
  },
  pinContainer: {
    paddingHorizontal: GeneralStyle.spacing.sm,
    paddingTop: GeneralStyle.spacing.xs,
    paddingBottom: GeneralStyle.spacing.sm,
    backgroundColor: Colors.ivory,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSoft,
  },
  header: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: GeneralStyle.spacing.sm,
    marginBottom: GeneralStyle.spacing.sm,
  },
  headerText: {
    flex: 1,
  },
  title: {
    ...FontsStyle.menuTitle,
    fontSize: FontSize.title,
    color: Colors.darkGreen,
  },
  subtitle: {
    ...FontsStyle.text,
    color: Colors.slate,
    marginTop: GeneralStyle.spacing.xs,
  },
  countBadge: {
    minWidth: GeneralStyle.size.badge,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: GeneralStyle.spacing.xs,
    paddingHorizontal: GeneralStyle.spacing.sm,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.md,
    backgroundColor: Colors.goldWash,
  },
  countText: {
    ...FontsStyle.menuTitle,
    fontSize: FontSize.title,
    color: Colors.color1,
    textAlign: 'center',
  },
  countLabel: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    fontSize: FontSize.body,
    textAlign: 'center',
  },
  calendarButton: {
    marginBottom: GeneralStyle.spacing.sm,
    paddingVertical: GeneralStyle.spacing.sm,
    backgroundColor: Colors.darkGreen,
    borderColor: Colors.color1,
  },
  calendarButtonText: {
    ...FontsStyle.text,
    color: Colors.ivory,
  },
});
