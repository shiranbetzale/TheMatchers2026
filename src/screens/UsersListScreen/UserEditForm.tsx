import React from 'react';
import {TextInput, View} from 'react-native';

import CustomButton, {
  BUTTON_ICON_SIZE,
} from '../../components/CustomButton/CustomButton';
import CloseIcon from '../../components/CloseIcon/CloseIcon';
import CustomText from '../../components/CustomText/CustomText';
import SaveIcon from '../../assets/images/save.svg';
import Colors from '../../utils/Colors';
import {styles} from './UsersListScreen.style';
import ChoiceRow from './ChoiceRow';
import {EditableUser, UserRole, normalizePhoneInput} from './UsersListScreen.helpers';

type UserEditFormProps = {
  editedUser: EditableUser;
  setEditedUser: React.Dispatch<React.SetStateAction<EditableUser>>;
  roles: UserRole[];
  isRTL: boolean;
  t: (key: string) => string;
  onCancel: () => void;
  onSave: () => void;
};

const UserEditForm = ({
  editedUser,
  setEditedUser,
  roles,
  isRTL,
  t,
  onCancel,
  onSave,
}: UserEditFormProps) => (
  <View style={styles.editorContainer}>
    <View
      style={[
        styles.editorTopActions,
        isRTL ? styles.editorTopActionsRtl : styles.editorTopActionsLtr,
      ]}>
      <CustomButton
        variant="icon"
        accessibilityLabel={t('cancel')}
        onPress={onCancel}
        style={styles.iconButton}>
        <CloseIcon />
      </CustomButton>
      <CustomButton
        variant="icon"
        accessibilityLabel={t('save')}
        onPress={onSave}
        style={styles.iconButton}>
        <SaveIcon width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />
      </CustomButton>
    </View>

    <CustomText text="fullName" customStyle={styles.inputLabel} />
    <TextInput
      value={editedUser.fullName}
      onChangeText={text => setEditedUser(prev => ({...prev, fullName: text}))}
      style={[styles.input, isRTL ? styles.textRight : styles.textLeft]}
      placeholder={t('fullName')}
      placeholderTextColor={Colors.placeholder}
    />
    <CustomText text="mobile" customStyle={styles.inputLabel} />
    <TextInput
      value={editedUser.phone}
      onChangeText={text =>
        setEditedUser(prev => ({...prev, phone: normalizePhoneInput(text)}))
      }
      style={[styles.input, isRTL ? styles.textRight : styles.textLeft]}
      placeholder={t('mobile')}
      placeholderTextColor={Colors.placeholder}
      keyboardType="phone-pad"
      inputMode="tel"
      maxLength={10}
    />
    <CustomText text="email" customStyle={styles.inputLabel} />
    <TextInput
      value={editedUser.email}
      onChangeText={text => setEditedUser(prev => ({...prev, email: text.trim()}))}
      style={[styles.input, isRTL ? styles.textRight : styles.textLeft]}
      placeholder={t('email')}
      placeholderTextColor={Colors.placeholder}
      keyboardType="email-address"
      inputMode="email"
      autoCapitalize="none"
    />
    <CustomText text="password" customStyle={styles.inputLabel} />
    <TextInput
      value={editedUser.password}
      onChangeText={text => setEditedUser(prev => ({...prev, password: text}))}
      style={[styles.input, isRTL ? styles.textRight : styles.textLeft]}
      placeholder={t('password')}
      placeholderTextColor={Colors.placeholder}
      secureTextEntry
    />

    <ChoiceRow
      titleKey="gender"
      options={['male', 'female']}
      value={editedUser.gender}
      onSelect={next => setEditedUser(prev => ({...prev, gender: next}))}
      isRTL={isRTL}
      t={t}
    />
    <ChoiceRow
      titleKey="role"
      options={roles}
      value={editedUser.role}
      onSelect={next =>
        setEditedUser(prev => ({...prev, role: next as UserRole}))
      }
      isRTL={isRTL}
      t={t}
    />
  </View>
);

export default UserEditForm;
