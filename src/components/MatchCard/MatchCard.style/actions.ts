import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import GeneralStyle from '../../../utils/GeneralStyle';
import {FontSize} from '../../../utils/FontsStyle';

export default StyleSheet.create({
  icon: {
    width: GeneralStyle.size.iconLarge,
    height: GeneralStyle.size.iconLarge,
    minWidth: GeneralStyle.size.iconLarge,
    minHeight: GeneralStyle.size.iconLarge,
    backgroundColor: Colors.ivory,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    padding: 0,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  mailIcon: {
    width: GeneralStyle.size.iconLarge,
    height: GeneralStyle.size.iconLarge,
    minWidth: GeneralStyle.size.iconLarge,
    minHeight: GeneralStyle.size.iconLarge,
    backgroundColor: Colors.ivory,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    padding: 0,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  infoButtons: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    gap: GeneralStyle.spacing.xs,
    marginTop: GeneralStyle.spacing.md,
    paddingTop: GeneralStyle.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
  },
  shareOptions: {
    width: '100%',
    marginTop: GeneralStyle.spacing.md,
    paddingTop: GeneralStyle.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.line,
  },
  shareOptionsRtl: {
    alignItems: 'flex-end',
  },
  shareOptionsLtr: {
    alignItems: 'flex-start',
  },
  shareOptionRow: {
    alignItems: 'center',
    gap: GeneralStyle.spacing.sm,
    maxWidth: '100%',
  },
  actionItem: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    marginTop: 3,
    fontSize: FontSize.micro,
    color: Colors.darkGreen,
    textAlign: 'center',
    width: '100%',
  },
});
