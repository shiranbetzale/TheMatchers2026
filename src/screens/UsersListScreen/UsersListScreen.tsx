import React from 'react';
import {FlatList, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {StackNavigationProp} from '@react-navigation/stack';

import {useLanguage} from '../../utils/LanguageProvider';
import {RootStackParamList} from '../../components/MainStackNavigation/MainStackNavigation.type';
import CustomText from '../../components/CustomText/CustomText';
import HomeScreen from '../HomeScreen/HomeScreen';
import {styles} from './UsersListScreen.style';
import {useUsersList} from './useUsersList';
import {getUserId} from './UsersListScreen.helpers';
import UsersListHeader from './UsersListHeader';
import UserListItem from './UserListItem';

const UsersListScreen = () => {
  const {t, isRTL} = useLanguage();
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();

  const {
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
  } = useUsersList();

  return (
    <HomeScreen
      disableScroll
      pinChildren={
        <UsersListHeader
          isRTL={isRTL}
          t={t}
          searchValue={searchValue}
          setSearchValue={setSearchValue}
          onAddUser={() => navigation.navigate('RegisterUserScreen')}
        />
      }>
      <View style={styles.container}>
        <FlatList
          data={filteredUsers}
          style={styles.list}
          keyExtractor={item => getUserId(item)}
          renderItem={({item}) => (
            <UserListItem
              item={item}
              editingUser={editingUser}
              editedUser={editedUser}
              setEditedUser={setEditedUser}
              roles={roles}
              isRTL={isRTL}
              t={t}
              onStartEdit={startEditing}
              onStopEdit={stopEditing}
              onSave={updateUser}
              onDelete={deleteUser}
            />
          )}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={<CustomText text="noUsersFound" />}
        />
      </View>
    </HomeScreen>
  );
};

export default UsersListScreen;
