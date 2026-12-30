import React from 'react';
import {View} from 'react-native';
import LogoutSvg from '../../assets/images/logout.svg';
import UserAddSvg from '../../assets/images/userAdd.svg';
import CustomButton, {BUTTON_ICON_SIZE} from '../../components/CustomButton/CustomButton';
import CustomText from '../../components/CustomText/CustomText';
import {styles} from '../../components/CustomMenu/CustomMenu.style';
import {useLanguage} from '../../utils/LanguageProvider';

type CandidatesHeaderProps = {
  onAddCandidate: () => void;
  onLogout: () => void;
};

// Top bar of the candidate list. There is no side menu for this account, so the
// bar shows only the brand and the two actions: add a candidate and sign out.
const CandidatesHeader = ({onAddCandidate, onLogout}: CandidatesHeaderProps) => {
  const {t, isRTL} = useLanguage();
  const rowStyle = isRTL ? styles.rowReverse : styles.row;

  return (
    <View style={[styles.container, rowStyle]}>
      <View style={styles.topAccent} />
      <View style={[styles.menuTitleContainer, rowStyle]}>
        <CustomText
          text={isRTL ? 'השדכנים' : 'THE MATCHERS'}
          customStyle={styles.title}
        />
      </View>
      <View
        style={[
          styles.sideSlot,
          isRTL ? styles.sideSlotStart : styles.sideSlotEnd,
        ]}>
        <CustomButton
          accessibilityLabel={t('logout')}
          customStyle={styles.iconButton}
          onPress={onLogout}
          icon={<LogoutSvg width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />}
        />
        <CustomButton
          accessibilityLabel={t('addChild')}
          customStyle={styles.iconButton}
          onPress={onAddCandidate}
          icon={<UserAddSvg width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />}
        />
      </View>
    </View>
  );
};

export default CandidatesHeader;
