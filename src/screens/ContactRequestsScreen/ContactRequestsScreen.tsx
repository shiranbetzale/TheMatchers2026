import React from 'react';
import {FlatList, View} from 'react-native';

import CustomText from '../../components/CustomText/CustomText';
import HomeScreen from '../HomeScreen/HomeScreen';
import WhiteCard from '../../components/WhiteCard/WhiteCard';
import {useLanguage} from '../../utils/LanguageProvider';
import {styles} from './ContactRequestsScreen.style';
import ContactRequestCard from './ContactRequestCard';
import {useContactRequests} from './useContactRequests';
import ContactRequestsHeader from './ContactRequestsHeader';

const ContactRequestsScreen = () => {
  const {isRTL} = useLanguage();
  const {requests, updatingId, fetchRequests, stats, updateRequest} =
    useContactRequests();

  return (
    <HomeScreen
      disableScroll
      pinChildren={<ContactRequestsHeader isRTL={isRTL} stats={stats} />}>
      <View style={styles.container}>
        <FlatList
          data={requests}
          keyExtractor={item => item.id}
          renderItem={({item}) => (
            <ContactRequestCard
              request={item}
              isUpdating={updatingId === item.id}
              onUpdate={updateRequest}
            />
          )}
          refreshing={false}
          onRefresh={fetchRequests}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <WhiteCard customStyle={styles.emptyCard}>
              <CustomText
                text="contactRequestsEmpty"
                customStyle={styles.emptyText}
              />
            </WhiteCard>
          }
        />
      </View>
    </HomeScreen>
  );
};

export default ContactRequestsScreen;
