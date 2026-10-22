import {useCallback, useMemo, useState} from 'react';
import {useFocusEffect} from '@react-navigation/native';

import api from '../../services/api';
import {useLanguage} from '../../utils/LanguageProvider';
import {useMessage} from '../../utils/MessageProvider';
import {
  EditableUser,
  User,
  UserRole,
  getUserId,
  normalizeGender,
  normalizePhoneInput,
  normalizePhoneSearchValue,
  normalizeRole,
  normalizeSearchValue,
  isValidEmail,
  isValidMobilePhone,
} from './UsersListScreen.helpers';

const emptyEditedUser: EditableUser = {
  fullName: '',
  phone: '',
  email: '',
  password: '',
  role: 'matchmaker',
  gender: 'male',
};

export const useUsersList = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editedUser, setEditedUser] = useState<EditableUser>(emptyEditedUser);
  const [searchValue, setSearchValue] = useState('');
  const {t} = useLanguage();
  const {showMessage} = useMessage();
  const roles: UserRole[] = useMemo(() => ['admin', 'matchmaker', 'user'], []);

  const fetchUsers = useCallback(async () => {
    try {
      const response = await api.get('/api/users/all');
      const nextUsers = Array.isArray(response.data?.users)
        ? response.data.users.map((user: User) => ({
            ...user,
            _id: getUserId(user),
          }))
        : [];

      setUsers(nextUsers.filter((user: User) => Boolean(user._id)));
    } catch (error: any) {
      showMessage({type: 'error', message: error.message || t('errorGeneric')});
    }
  }, [showMessage, t]);

  useFocusEffect(
    useCallback(() => {
      fetchUsers();
    }, [fetchUsers]),
  );

  const filteredUsers = useMemo(() => {
    const normalizedSearch = normalizeSearchValue(searchValue);
    const normalizedPhoneSearch = normalizePhoneSearchValue(searchValue);

    if (!normalizedSearch && !normalizedPhoneSearch) {
      return users;
    }

    return users.filter(user => {
      const name = normalizeSearchValue(user.fullName);
      const email = normalizeSearchValue(user.email);
      const phone = normalizePhoneSearchValue(user.phone);

      return (
        name.includes(normalizedSearch) ||
        email.includes(normalizedSearch) ||
        (normalizedPhoneSearch ? phone.includes(normalizedPhoneSearch) : false)
      );
    });
  }, [searchValue, users]);

  const deleteUser = (id: string) => {
    showMessage({
      type: 'error',
      title: t('delete'),
      message: t('deleteUserConfirm'),
      confirmText: t('delete'),
      cancelText: t('cancel'),
      autoDismissMs: false,
      onConfirm: async () => {
        try {
          await api.delete(`/api/users/delete/${id}`);
          showMessage({type: 'success', message: t('userDeleted')});
          fetchUsers();
        } catch (error: any) {
          showMessage({
            type: 'error',
            message: error.message || t('errorGeneric'),
          });
        }
      },
    });
  };

  const startEditing = (user: User) => {
    setEditingUser(user);
    setEditedUser({
      fullName: user.fullName || '',
      phone: user.phone || '',
      email: user.email || '',
      password: '',
      role: normalizeRole(user.role),
      gender: normalizeGender(user.gender),
    });
  };

  const stopEditing = () => {
    setEditingUser(null);
    setEditedUser(emptyEditedUser);
  };

  const updateUser = async () => {
    const editingUserId = getUserId(editingUser || {});

    if (!editingUser || !editingUserId) return;

    const cleanFullName = editedUser.fullName.trim();
    const cleanPhone = normalizePhoneInput(editedUser.phone);
    const cleanEmail = editedUser.email.trim().toLowerCase();

    if (!cleanFullName || !cleanPhone || !cleanEmail) {
      showMessage({type: 'error', message: t('errorRequiredFields')});
      return;
    }

    if (!isValidMobilePhone(cleanPhone)) {
      showMessage({type: 'error', message: t('invalidPhone')});
      return;
    }

    if (!isValidEmail(cleanEmail)) {
      showMessage({type: 'error', message: t('invalidEmail')});
      return;
    }

    try {
      await api.put(`/api/users/update/${editingUserId}`, {
        fullName: cleanFullName,
        email: cleanEmail,
        phone: cleanPhone,
        role: editedUser.role,
        gender: editedUser.gender,
        ...(editedUser.password ? {password: editedUser.password} : {}),
      });
      showMessage({type: 'success', message: t('userUpdated')});
      stopEditing();
      fetchUsers();
    } catch (error: any) {
      showMessage({type: 'error', message: error.message || t('errorGeneric')});
    }
  };

  return {
    users,
    editingUser,
    editedUser,
    setEditedUser,
    searchValue,
    setSearchValue,
    roles,
    filteredUsers,
    deleteUser,
    startEditing,
    stopEditing,
    updateUser,
  };
};
