import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import GeneralStyle from '../../../utils/GeneralStyle';
import {CardBorderStyle} from '../../../utils/SharedStyles';
import {FontSize, FontsStyle} from '../../../utils/FontsStyle';

export default StyleSheet.create({
  previewCard: {
    ...CardBorderStyle,
    minHeight: 260,
    justifyContent: 'center',
    gap: GeneralStyle.spacing.md,
    padding: GeneralStyle.spacing.lg,
    backgroundColor: Colors.ivory,
  },
  previewHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: GeneralStyle.spacing.md,
  },
  avatar: {
    width: GeneralStyle.size.largeControl,
    height: GeneralStyle.size.largeControl,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 29,
    backgroundColor: Colors.navyDeep,
    borderWidth: 1,
    borderColor: Colors.premiumLine,
  },
  avatarText: {
    ...FontsStyle.menuTitle,
    color: Colors.white,
    fontSize: FontSize.display,
    textAlign: 'center',
  },
  previewTitleBlock: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 2,
  },
  previewName: {
    ...FontsStyle.subTitle,
    color: Colors.darkGreen,
    fontSize: FontSize.heading,
    textAlign: 'right',
  },
  previewMeta: {
    ...FontsStyle.text,
    color: Colors.slate,
    textAlign: 'right',
  },
  infoGrid: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: GeneralStyle.spacing.xs,
  },
  infoChip: {
    paddingHorizontal: GeneralStyle.spacing.sm,
    paddingVertical: GeneralStyle.spacing.xs,
    borderWidth: 1,
    borderColor: Colors.borderSoft,
    borderRadius: GeneralStyle.radius.sm,
    backgroundColor: Colors.goldWash,
  },
  infoChipText: {
    ...FontsStyle.text,
    color: Colors.darkGreen,
    fontSize: FontSize.caption,
  },
  profileLine: {
    height: 9,
    width: '100%',
    borderRadius: 999,
    backgroundColor: Colors.line,
  },
  profileLineShort: {
    width: '68%',
    alignSelf: 'flex-end',
  },
});
