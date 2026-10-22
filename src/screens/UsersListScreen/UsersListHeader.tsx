import React from 'react';
import {TextInput, View} from 'react-native';

import CustomButton, {
  BUTTON_ICON_SIZE,
} from '../../components/CustomButton/CustomButton';
import CustomText from '../../components/CustomText/CustomText';
import UserAddIcon from '../../assets/images/userAdd.svg';
import Colors from '../../utils/Colors';
import {styles} from './UsersListScreen.style';

type UsersListHeaderProps = {
  isRTL: boolean;
  t: (key: string) => string;
  searchValue: string;
  setSearchValue: (value: string) => void;
  onAddUser: () => void;
};

const UsersListHeader = ({
  isRTL,
  t,
  searchValue,
  setSearchValue,
  onAddUser,
}: UsersListHeaderProps) => (
  <View style={styles.headerWrapper}>
    <View style={[styles.headerRow, isRTL ? styles.rowReverse : styles.row]}>
      <CustomText text="usersList" customStyle={styles.title} />
      <CustomButton
        variant="icon"
        accessibilityLabel={t('registerUser')}
        onPress={onAddUser}
        icon={<UserAddIcon width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />}
      />
    </View>

    <TextInput
      value={searchValue}
      onChangeText={setSearchValue}
      style={[styles.searchInput, isRTL ? styles.textRight : styles.textLeft]}
      placeholder={t('usersSearchPlaceholder')}
      placeholderTextColor={Colors.placeholder}
      autoCorrect={false}
      autoCapitalize="none"
      keyboardType="default"
    />
  </View>
);

export default UsersListHeader;
