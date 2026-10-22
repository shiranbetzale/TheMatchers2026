import React from 'react';
import {Text, View} from 'react-native';

import CustomButton, {
  BUTTON_ICON_SIZE,
} from '../../components/CustomButton/CustomButton';
import EditIcon from '../../assets/images/edit.svg';
import TrashIcon from '../../assets/images/trash.svg';
import {styles} from './UsersListScreen.style';
import UserEditForm from './UserEditForm';
import {
  EditableUser,
  User,
  UserRole,
  getUserId,
  normalizeGender,
  normalizeRole,
} from './UsersListScreen.helpers';

type UserListItemProps = {
  item: User;
  editingUser: User | null;
  editedUser: EditableUser;
  setEditedUser: React.Dispatch<React.SetStateAction<EditableUser>>;
  roles: UserRole[];
  isRTL: boolean;
  t: (key: string) => string;
  onStartEdit: (user: User) => void;
  onStopEdit: () => void;
  onSave: () => void;
  onDelete: (id: string) => void;
};

const UserListItem = ({
  item,
  editingUser,
  editedUser,
  setEditedUser,
  roles,
  isRTL,
  t,
  onStartEdit,
  onStopEdit,
  onSave,
  onDelete,
}: UserListItemProps) => (
  <View style={styles.card}>
    {getUserId(editingUser || {}) === getUserId(item) ? (
      <UserEditForm
        editedUser={editedUser}
        setEditedUser={setEditedUser}
        roles={roles}
        isRTL={isRTL}
        t={t}
        onCancel={onStopEdit}
        onSave={onSave}
      />
    ) : (
      <View style={[styles.viewRow, isRTL ? styles.rowReverse : styles.row]}>
        <View style={styles.userDetails}>
          <Text
            style={[
              styles.primaryText,
              isRTL ? styles.textRight : styles.textLeft,
            ]}>
            {item.fullName}
          </Text>
          <Text
            style={[
              styles.secondaryText,
              isRTL ? styles.textRight : styles.textLeft,
            ]}>
            {item.phone}
          </Text>
          <Text
            style={[
              styles.secondaryText,
              isRTL ? styles.textRight : styles.textLeft,
            ]}>
            {item.email || '-'}
          </Text>
          <Text
            style={[
              styles.metaText,
              isRTL ? styles.textRight : styles.textLeft,
            ]}>
            {isRTL
              ? `${t(normalizeGender(item.gender))} • ${t(normalizeRole(item.role))}`
              : `${t(normalizeRole(item.role))} • ${t(normalizeGender(item.gender))}`}
          </Text>
        </View>

        <View
          style={[
            styles.actionRow,
            isRTL ? styles.actionsSideRtl : styles.actionsSideLtr,
          ]}>
          <CustomButton
            variant="iconDanger"
            accessibilityLabel={t('delete')}
            onPress={() => onDelete(item._id)}
            icon={<TrashIcon width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />}
          />
          <CustomButton
            variant="icon"
            accessibilityLabel={t('edit')}
            onPress={() => onStartEdit(item)}
            icon={<EditIcon width={BUTTON_ICON_SIZE} height={BUTTON_ICON_SIZE} />}
          />
        </View>
      </View>
    )}
  </View>
);

export default UserListItem;
